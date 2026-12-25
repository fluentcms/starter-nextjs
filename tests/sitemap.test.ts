import assert from "node:assert/strict";
import { test } from "node:test";
import { sitemap, sitemapFile, sitemapUrls } from "../lib/sitemap";

const origin = "https://www.example.com";
const updatedAt = "2026-12-24T10:00:00Z";
const translated = { en: { slug: "welcome", contentLocale: "en", updatedAt }, fr: { slug: "bienvenue", contentLocale: "fr", updatedAt } };
const copied = { en: { slug: "only", contentLocale: "en", updatedAt }, fr: { slug: "seul", contentLocale: "en", updatedAt } };

test("the sitemap has the lists and each article with a text of its own", () => {
  const urls = sitemapUrls(origin, [translated, copied]);
  assert.deepEqual(
    urls.map(({ url }) => url.slice(origin.length)),
    ["/en/articles", "/fr/articles", "/en/articles/welcome", "/fr/articles/bienvenue", "/en/articles/only"],
  );
  assert.equal(urls[2].languages?.fr, `${origin}/fr/articles/bienvenue`);
  assert.equal(urls[4].languages, undefined);
});

test("up to the limit it is one file, which escapes what it holds", () => {
  const xml = sitemap(origin, [{ url: `${origin}/a?b&c`, lastModified: updatedAt, languages: { fr: `${origin}/"` } }], 1);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset /);
  assert.ok(xml.includes(`<loc>${origin}/a?b&#38;c</loc><xhtml:link rel="alternate" hreflang="fr" href="${origin}/&#34;"/><lastmod>${updatedAt}</lastmod>`));
  assert.equal(sitemapFile("1.xml", [{ url: origin }], 1), null);
});

test("past the limit it is an index of files that hold every URL once", () => {
  const urls = Array.from({ length: 5 }, (_, index) => ({ url: `${origin}/${index}` }));
  const index = sitemap(origin, urls, 2);
  assert.ok(index.includes("<sitemapindex "));
  assert.deepEqual([...index.matchAll(/sitemaps\/(\d+)\.xml/g)].map(([, file]) => file), ["1", "2", "3"]);
  const files = [1, 2, 3].map((file) => sitemapFile(`${file}.xml`, urls, 2) ?? "");
  assert.deepEqual(files.flatMap((file) => [...file.matchAll(/<loc>([^<]*)/g)].map(([, url]) => url)), urls.map(({ url }) => url));
  for (const file of ["0.xml", "4.xml", "01.xml", "1", "x.xml", "../1.xml"]) {
    assert.equal(sitemapFile(file, urls, 2), null, file);
  }
});
