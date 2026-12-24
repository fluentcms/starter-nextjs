import assert from "node:assert/strict";
import { test } from "node:test";
import { effectOf } from "../lib/deliveries";

const id = "01a2a8fb-7f90-796d-a233-c171ba9288d2";

test("a change of an asset, of a preset or of the widths revalidates the media", () => {
  assert.deepEqual(effectOf("cache.invalidated", { tags: [`media:${id}`] }), { revalidate: ["media"] });
  assert.deepEqual(effectOf("cache.invalidated", { tags: [`media-presets:${id}`] }), { revalidate: ["media"] });
  for (const event of ["media.updated", "media.replaced", "media.deleted"]) {
    assert.deepEqual(effectOf(event, {}), { revalidate: ["media"] }, event);
  }
});

test("the content events that change what is published revalidate the type and the entry", () => {
  for (const event of ["content.published", "content.unpublished", "content.trashed", "content.restored", "content.purged"]) {
    assert.deepEqual(effectOf(event, { type: "article", documentId: id }), { revalidate: ["article", `article:${id}`] }, event);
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

test("cache.invalidated revalidates the types it names, in tags or in types, once each", () => {
  const data = { tags: [`type:${id}:article`, "type:global:author", `entry:${id}`, `site:${id}`, 7], types: ["article", "tag", "not a type"] };
  assert.deepEqual(effectOf("cache.invalidated", data), { revalidate: ["article", "author", "tag"] });
});

test("past 100 types every read is revalidated", () => {
  const types = Array.from({ length: 101 }, (_, index) => `type${index}`);
  assert.deepEqual(effectOf("cache.invalidated", { types }), { revalidate: ["*"] });
  assert.deepEqual(effectOf("cache.invalidated", { types: types.slice(1) }), { revalidate: types.slice(1) });
});

test("a body the site cannot use is malformed", () => {
  assert.ok("malformed" in effectOf("cache.invalidated", {}));
  assert.ok("malformed" in effectOf("content.published", { type: "article" }));
  assert.ok("malformed" in effectOf("content.published", { type: "*", documentId: id }));
});
