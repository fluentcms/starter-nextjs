import { isLocale, locales, type Locale } from "./locales";

export function articlesPath(locale: Locale, page = 1): string {
  return page > 1 ? `/${locale}/articles/page/${page}` : `/${locale}/articles`;
}

export function articlePath(locale: Locale, slug: string): string {
  return `/${locale}/articles/${encodeURIComponent(slug)}`;
}

// A URL of its own: a browser may answer the published URL from its cache (stale-while-revalidate), whatever the cookies.
export function draftPath(locale: Locale, slug: string): string {
  return `${articlePath(locale, slug)}?preview`;
}

// The host's rule for a slug: lower case letters and digits, separated by single hyphens.
export function isSlug(value: unknown): value is string {
  return typeof value === "string" && /^[\p{Ll}\p{Lm}\p{Lo}\p{Nd}]+(?:-[\p{Ll}\p{Lm}\p{Lo}\p{Nd}]+)*$/u.test(value);
}

// The `[slug]` param arrives percent-encoded in a page and decoded in generateMetadata; a slug holds no "%".
export function slugFromParam(param: string): string {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

// Next.js stores a page under the path of the request, and on Windows and macOS /FR/articles and /fr/articles are one file.
// So a path in another letter case is refused before it renders, as are an unknown locale and a slug that no article can
// have, whose 404 would each be stored.
export function isRefusedPath(pathname: string): boolean {
  const [locale, section, ...rest] = pathname.split("/").filter(Boolean).map(slugFromParam);
  if (locale === undefined) {
    return false;
  }
  if (!isLocale(locale)) {
    return section === "articles" || locales.some((known) => known.toLowerCase() === locale.toLowerCase());
  }
  return section === "articles" && rest.length === 1 && !isSlug(rest[0]);
}

// A list always has its first page, which may be empty; an empty page after it is past the last one.
export function isPastLastPage(page: number, count: number): boolean {
  return page > 1 && count === 0;
}
