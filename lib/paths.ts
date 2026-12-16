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

// The `[slug]` param arrives percent-encoded in a page and decoded in generateMetadata; a slug holds no "%".
export function slugFromParam(param: string): string {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}
