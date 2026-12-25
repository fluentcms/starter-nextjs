import assert from "node:assert/strict";
import { test } from "node:test";
import type { RichText } from "@fluentcms/client";
import { headingIds, referencesOf } from "../lib/rich-text";

const id = "01a2a8fb-7f90-796d-a233-c171ba9288d2";

function doc(...content: unknown[]): RichText {
  return { type: "doc", content } as RichText;
}

function heading(...texts: string[]) {
  return { type: "heading", attrs: { level: 2 }, content: texts.map((text) => ({ type: "text", text })) };
}

test("each heading has an id of its words, once in the page", () => {
  const headings = [heading("Section 2"), heading("L’été ", "à Paris!"), heading("Section 2"), heading("section-2-2"), heading("…"), heading()];
  const ids = headingIds(doc({ type: "blockquote", content: [headings[0]] }, ...headings.slice(1)));
  assert.deepEqual([...ids.values()], ["section-2", "l-été-à-paris", "section-2-2", "section-2-2-2", "section", "section-3"]);
});

test("the assets and the linked entries are found at any depth, once each", () => {
  const link = { type: "entryLink", attrs: { entryType: "article", entryId: id.toUpperCase() } };
  const text = { type: "text", text: "a", marks: [{ type: "bold" }, link] };
  const media = { type: "media", attrs: { mediaId: "asset" } };
  const { media: assets, entries } = referencesOf(doc({ type: "paragraph", content: [text, media] }, { type: "listItem", content: [text, media] }));
  assert.deepEqual([...assets], ["asset"]);
  assert.deepEqual([...entries], [["article", new Set([id])]]);
});

test("a link without a valid entry, and no value, name nothing", () => {
  const marks = [{ type: "entryLink", attrs: { entryType: "article", entryId: "../x" } }, { type: "entryLink" }, null];
  assert.equal(referencesOf(doc({ type: "text", text: "a", marks }, null)).entries.size, 0);
  assert.equal(referencesOf(null).media.size, 0);
  assert.equal(headingIds(undefined).size, 0);
});
