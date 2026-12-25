import assert from "node:assert/strict";
import { test } from "node:test";
import { effectOf } from "../lib/deliveries";

const id = "01a2a8fb-7f90-796d-a233-c171ba9288d2";
const other = "01a2a8fb-7f90-796d-a233-c171ba9288d3";

test("a change of an asset, of a preset or of the widths revalidates the media", () => {
  assert.deepEqual(effectOf("cache.invalidated", { tags: [`media:${id}`] }), { revalidate: ["media"], removed: false });
  assert.deepEqual(effectOf("cache.invalidated", { tags: [`media-presets:${id}`] }), { revalidate: ["media"], removed: false });
  for (const event of ["media.updated", "media.replaced"]) {
    assert.deepEqual(effectOf(event, {}), { revalidate: ["media"], removed: false }, event);
  }
  assert.deepEqual(effectOf("media.deleted", {}), { revalidate: ["media"], removed: true });
});

test("the content events that change what is published revalidate the lists of the type and the entry", () => {
  for (const [event, removed] of [
    ["content.published", false],
    ["content.restored", false],
    ["content.unpublished", true],
    ["content.trashed", true],
    ["content.purged", true],
  ] as const) {
    assert.deepEqual(effectOf(event, { type: "article", documentId: id }), { revalidate: ["article", `entry:${id}`], removed }, event);
  }
});

test("the other events are ignored", () => {
  const events = [
    "content.created",
    "content.draft_saved",
    "content.scheduled",
    "content.assigned",
    "content.stage_changed",
    "content.publish_gate_bypassed",
    "media.uploaded",
    "media.moved",
  ];
  for (const event of events) {
    assert.deepEqual(effectOf(event, { type: "article", documentId: id }), { ignored: true }, event);
  }
});

test("cache.invalidated with an entry leaves the pages of the other entries", () => {
  const data = { tags: [`entry:${id.toUpperCase()}`, `type:${other}:article`], types: ["article"] };
  assert.deepEqual(effectOf("cache.invalidated", data), { revalidate: ["article", `entry:${id}`], removed: false });
});

test("cache.invalidated names several entries when a target they refer to is removed", () => {
  const data = { tags: [`entry:${id}`, `entry:${other}`], types: ["article", "author"] };
  assert.deepEqual(effectOf("cache.invalidated", data), { revalidate: ["article", "author", `entry:${id}`, `entry:${other}`], removed: false });
});

test("cache.invalidated without an entry, or for a site, revalidates every entry of the types", () => {
  const data = { tags: [`type:${id}:article`, "type:global:author", 7], types: ["article", "tag", "not a type"] };
  const revalidate = ["article", "article:*", "author", "author:*", "tag", "tag:*"];
  assert.deepEqual(effectOf("cache.invalidated", data), { revalidate, removed: false });
  const site = { tags: [`site:${id}`, `entry:${other}`], types: ["article"] };
  assert.deepEqual(effectOf("cache.invalidated", site), { revalidate: ["article", "article:*"], removed: false });
});

test("past 100 tags every read is revalidated", () => {
  const types = Array.from({ length: 51 }, (_, index) => `type${index}`);
  assert.deepEqual(effectOf("cache.invalidated", { types }), { revalidate: ["*"], removed: false });
  assert.deepEqual(effectOf("cache.invalidated", { types: types.slice(1) }), {
    revalidate: types.slice(1).flatMap((type) => [type, `${type}:*`]),
    removed: false,
  });
});

test("a body the site cannot use is malformed", () => {
  assert.ok("malformed" in effectOf("cache.invalidated", {}));
  assert.ok("malformed" in effectOf("content.published", { type: "article" }));
  assert.ok("malformed" in effectOf("content.published", { type: "*", documentId: id }));
});
