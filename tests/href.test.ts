import assert from "node:assert/strict";
import { test } from "node:test";
import { safeHref } from "../lib/href";

test("a link with a known scheme or with none is kept", () => {
  const links = ["https://example.com/a", "HTTP://example.com", "mailto:a@example.com", "tel:+3312345", "/fr/articles", "#section-2", "other-page", "?page=2", "a/b:c", "#a:b"];
  for (const href of links) {
    assert.equal(safeHref(href), href);
  }
  assert.equal(safeHref("  /a  "), "/a");
});

test("another scheme, another host and a control character are refused", () => {
  const links = ["javascript:alert(1)", "JavaScript:alert(1)", "java\tscript:alert(1)", " javascript:alert(1)", "data:text/html,x", "ftp://example.com"];
  for (const href of [...links, "//example.com", "/\\example.com", "\\\\example.com", "\\/example.com", "/\t/example.com", "", "  ", null, 7]) {
    assert.equal(safeHref(href), null, String(href));
  }
});
