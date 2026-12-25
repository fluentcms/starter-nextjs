import assert from "node:assert/strict";
import { test } from "node:test";
import { articlePath, articlesPath, draftPath, isPastLastPage, isRefusedPath, isSlug, slugFromParam } from "../lib/paths";

test("the paths of the pages", () => {
  assert.equal(articlesPath("en"), "/en/articles");
  assert.equal(articlesPath("fr", 1), "/fr/articles");
  assert.equal(articlesPath("fr", 3), "/fr/articles/page/3");
  assert.equal(articlePath("en", "a-slug"), "/en/articles/a-slug");
  assert.equal(articlePath("en", "é"), "/en/articles/%C3%A9");
  assert.equal(draftPath("en", "a-slug"), "/en/articles/a-slug?preview");
});

test("a slug is lower case letters and digits with single hyphens", () => {
  for (const slug of ["a", "post-7", "2026", "été-à-paris", "日本語"]) {
    assert.equal(isSlug(slug), true, slug);
  }
  for (const slug of ["", "Post-8", "made_up", "a--b", "-a", "a-", "a b", "a.b", "a/b", "..", "%E0%A4%A", "__build__", null, 7]) {
    assert.equal(isSlug(slug), false, String(slug));
  }
});

test("a param is decoded once, and kept when its escape is malformed", () => {
  assert.equal(slugFromParam("%C3%A9t%C3%A9"), "été");
  assert.equal(slugFromParam("a-slug"), "a-slug");
  assert.equal(slugFromParam("%E0%A4%A"), "%E0%A4%A");
});

test("a locale in another letter case is refused", () => {
  for (const path of ["/FR/articles", "/EN/articles/post-7", "/En", "/EN/articles/page/2", "/%46R/articles"]) {
    assert.equal(isRefusedPath(path), true, path);
  }
});

test("an unknown locale is refused before its 404 is rendered and stored", () => {
  for (const path of ["/de/articles", "/de/articles/post-7", "/de/articles/page/2"]) {
    assert.equal(isRefusedPath(path), true, path);
  }
});

test("a slug that no article can have is refused", () => {
  for (const path of ["/en/articles/Post-8", "/en/articles/made_up", "/en/articles/a--b", "/en/articles/a%20b", "/en/articles/%E0%A4%A"]) {
    assert.equal(isRefusedPath(path), true, path);
  }
});

test("the other paths go to their page", () => {
  const paths = ["/", "/en", "/en/articles", "/fr/articles/post-7", "/fr/articles/%C3%A9t%C3%A9", "/en/articles/page/2", "/api/revalidate", "/sitemap.xml", "/sitemaps/1.xml"];
  for (const path of paths) {
    assert.equal(isRefusedPath(path), false, path);
  }
});

test("an empty page is past the last one, unless it is the first", () => {
  assert.equal(isPastLastPage(4, 0), true);
  assert.equal(isPastLastPage(4, 1), false);
  assert.equal(isPastLastPage(1, 0), false);
});
