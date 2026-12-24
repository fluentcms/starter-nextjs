import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { articleLinks, contentLocaleOf, languagesOf, listMetadata, ownPaths, type Addresses } from "../lib/seo";
import { siteOrigin } from "../lib/site-origin";

const origin = "https://www.example.com";
const translated: Addresses = { en: { slug: "welcome", contentLocale: "en" }, fr: { slug: "bienvenue", contentLocale: "fr" } };
const copied: Addresses = { en: { slug: "welcome", contentLocale: "en" }, fr: { slug: "bienvenue", contentLocale: "en" } };

afterEach(() => {
  delete process.env.FLUENTCMS_SITE_ORIGIN;
});

test("the text is in the locale the body fell back to, or in that of the page", () => {
  assert.equal(contentLocaleOf({ fallbacks: { body: "en" } }, "fr"), "en");
  assert.equal(contentLocaleOf({ fallbacks: { title: "en" } }, "fr"), "fr");
  assert.equal(contentLocaleOf({}, "fr"), "fr");
});

test("a translated article is its own canonical page and names each translation", () => {
  const languages = {
    en: `${origin}/en/articles/welcome`,
    fr: `${origin}/fr/articles/bienvenue`,
    "x-default": `${origin}/en/articles/welcome`,
  };
  assert.deepEqual(articleLinks(origin, "en", translated), { canonical: languages.en, languages });
  assert.deepEqual(articleLinks(origin, "fr", translated), { canonical: languages.fr, languages });
});

test("a copy points at the page of its text and is no alternate", () => {
  assert.deepEqual(articleLinks(origin, "fr", copied), { canonical: `${origin}/en/articles/welcome`, languages: undefined });
  assert.deepEqual(articleLinks(origin, "en", copied), { canonical: `${origin}/en/articles/welcome`, languages: undefined });
  assert.deepEqual(ownPaths(copied), { en: "/en/articles/welcome" });
});

test("a copy whose text has no page on the site has no canonical URL", () => {
  assert.equal(articleLinks(origin, "fr", { fr: { slug: "bienvenue", contentLocale: "de" } }).canonical, undefined);
  assert.equal(articleLinks(origin, "fr", { fr: { slug: "bienvenue", contentLocale: "en" } }).canonical, undefined);
});

test("without the default locale there is no x-default", () => {
  assert.equal(languagesOf(origin, { fr: "/fr/a" }), undefined);
  assert.equal(languagesOf(origin, { en: "/en/a", fr: "/fr/a" })?.["x-default"], `${origin}/en/a`);
});

test("only the first page of the list has alternates", () => {
  assert.deepEqual(listMetadata(origin, "fr", 1).alternates?.languages, {
    en: `${origin}/en/articles`,
    fr: `${origin}/fr/articles`,
    "x-default": `${origin}/en/articles`,
  });
  assert.deepEqual(listMetadata(origin, "fr", 2).alternates, { canonical: `${origin}/fr/articles/page/2`, languages: undefined });
});

test("without the site's origin there is no canonical URL and no alternate", () => {
  assert.deepEqual(articleLinks(null, "en", translated), {});
  assert.deepEqual(listMetadata(null, "en", 1).alternates, { canonical: undefined, languages: undefined });
});

test("the site's origin is an http or https origin and nothing more", () => {
  for (const [value, expected] of [
    [origin, origin],
    [`${origin}/`, origin],
    ["http://localhost:3000", "http://localhost:3000"],
    ["", null],
    [`${origin}/blog`, null],
    ["www.example.com", null],
    ["https://WWW.example.com", null],
    ["https://www.example.com:443", null],
    ["javascript:alert(1)", null],
  ] as const) {
    process.env.FLUENTCMS_SITE_ORIGIN = value;
    assert.equal(siteOrigin(), expected, value);
  }
  delete process.env.FLUENTCMS_SITE_ORIGIN;
  assert.equal(siteOrigin(), null);
});
