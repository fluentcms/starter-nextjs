import type { Metadata } from "next";
import type { Article } from "@/cms/fluentcms";
import { defaultLocale, locales, type Locale } from "./locales";
import { articlePath, articlesPath } from "./paths";
import { textsOf } from "./texts";

// An article in one locale: its slug there, and the locale its text is in.
export interface Address {
  slug: string;
  contentLocale: string;
}

export type Addresses = Partial<Record<Locale, Address>>;

export type DatedAddress = Address & { updatedAt?: string };

export type ListedArticle = Partial<Record<Locale, DatedAddress>>;

export type Paths = Partial<Record<Locale, string>>;

// The host fills an empty body from the fallback locale and names that locale, so the page is a copy under this locale's
// address. A title alone does not tell: the schema requires it in each locale.
export function contentLocaleOf(article: Pick<Article, "fallbacks">, locale: Locale): string {
  return article.fallbacks?.body ?? locale;
}

// The article's page in each locale that has a text of its own; a copy of another locale is left out.
export function ownPaths(addresses: Addresses): Paths {
  const paths: Paths = {};
  for (const locale of locales) {
    const address = addresses[locale];
    if (address?.contentLocale === locale) {
      paths[locale] = articlePath(locale, address.slug);
    }
  }
  return paths;
}

// The hreflang links of a page, itself among them; none when it is in one locale only.
export function languagesOf(origin: string, paths: Paths): Record<string, string> | undefined {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    if (paths[locale]) {
      languages[locale] = origin + paths[locale];
    }
  }
  if (Object.keys(languages).length < 2) {
    return undefined;
  }
  if (paths[defaultLocale]) {
    languages["x-default"] = origin + paths[defaultLocale];
  }
  return languages;
}

// The canonical URL of a copy is the page of the locale its text is in, and a copy has no alternates.
export function articleLinks(origin: string | null, locale: Locale, addresses: Addresses) {
  if (!origin) {
    return {};
  }
  const paths = ownPaths(addresses);
  const canonical = locales.find((known) => known === addresses[locale]?.contentLocale);
  return {
    canonical: canonical && paths[canonical] ? origin + paths[canonical] : undefined,
    languages: canonical === locale ? languagesOf(origin, paths) : undefined,
  };
}

// The first page of the list is there in every locale. A later one has no counterpart, since each locale has articles of its own.
export function listPaths(): Paths {
  return Object.fromEntries(locales.map((locale) => [locale, articlesPath(locale)]));
}

export function listMetadata(origin: string | null, locale: Locale, page: number): Metadata {
  const title = textsOf(locale).articles;
  const canonical = origin ? origin + articlesPath(locale, page) : undefined;
  const languages = origin && page === 1 ? languagesOf(origin, listPaths()) : undefined;
  return { title, alternates: { canonical, languages }, openGraph: { type: "website", title, url: canonical } };
}
