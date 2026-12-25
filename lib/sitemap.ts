import { locales, type Locale } from "./locales";
import { languagesOf, listPaths, ownPaths, type ListedArticle, type Paths } from "./seo";

// The most the protocol allows in one file.
export const urlsPerFile = 50_000;

export interface SitemapUrl {
  url: string;
  lastModified?: string;
  languages?: Record<string, string>;
}

function escape(value: string): string {
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

function urlsOf(origin: string, paths: Paths, updatedAt: (locale: Locale) => string | undefined): SitemapUrl[] {
  const languages = languagesOf(origin, paths);
  return locales
    .filter((locale) => paths[locale])
    .map((locale) => ({ url: origin + paths[locale], lastModified: updatedAt(locale), languages }));
}

// The lists, and every article in each locale that has it.
export function sitemapUrls(origin: string, articles: ListedArticle[]): SitemapUrl[] {
  return [
    ...urlsOf(origin, listPaths(), () => undefined),
    ...articles.flatMap((article) => urlsOf(origin, ownPaths(article), (locale) => article[locale]?.updatedAt)),
  ];
}

const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
const namespace = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

export function urlSet(urls: SitemapUrl[]): string {
  const entries = urls.map(({ url, lastModified, languages }) => {
    const links = Object.entries(languages ?? {}).map(
      ([language, href]) => `<xhtml:link rel="alternate" hreflang="${escape(language)}" href="${escape(href)}"/>`,
    );
    return `<url><loc>${escape(url)}</loc>${links.join("")}${lastModified ? `<lastmod>${escape(lastModified)}</lastmod>` : ""}</url>\n`;
  });
  return `${declaration}<urlset ${namespace} xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("")}</urlset>\n`;
}

export function sitemapIndex(origin: string, files: number): string {
  const entries = Array.from({ length: files }, (_, index) => `<sitemap><loc>${escape(origin)}/sitemaps/${index + 1}.xml</loc></sitemap>\n`);
  return `${declaration}<sitemapindex ${namespace}>\n${entries.join("")}</sitemapindex>\n`;
}

// `/sitemap.xml`: every URL, or past the limit of one file the index of `/sitemaps/<number>.xml`.
export function sitemap(origin: string, urls: SitemapUrl[], perFile = urlsPerFile): string {
  return urls.length > perFile ? sitemapIndex(origin, Math.ceil(urls.length / perFile)) : urlSet(urls);
}

// One file of the index, or null when there is none of that name.
export function sitemapFile(file: string, urls: SitemapUrl[], perFile = urlsPerFile): string | null {
  const number = Number(/^([1-9]\d{0,5})\.xml$/.exec(file)?.[1] ?? 0);
  const part = number > 0 && urls.length > perFile ? urls.slice((number - 1) * perFile, number * perFile) : [];
  return part.length > 0 ? urlSet(part) : null;
}
