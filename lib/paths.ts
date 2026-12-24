import type { Locale } from "./locales";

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
