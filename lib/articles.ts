import "server-only";
import { and, FluentCmsProblem, type FieldFilter, type Reference } from "@fluentcms/client";
import { cacheLife, cacheTag } from "next/cache";
import { ArticleFields, type Article, type Author, type Tag } from "@/cms/fluentcms";
import { getCms } from "./cms";
import { locales, type Locale } from "./locales";
import { readBodyReferences } from "./references";
import { contentLocaleOf, type Addresses, type DatedAddress, type ListedArticle } from "./seo";
import { allTag, entryTag, typeTag, wholeTypeTag, withRemoved } from "./tags";

export const articlesPerPage = 10;

export function populated<T extends Author | Tag>(relation: T | Reference | null | undefined): T | null {
  return relation && "name" in relation ? (relation as T) : null;
}

// The code tells a problem of the API from the 404 of a wrong FLUENTCMS_URL, which must show as an error.
function isNotFound(error: unknown): boolean {
  return error instanceof FluentCmsProblem && error.status === 404 && error.code !== undefined;
}

export async function listArticles(locale: Locale, page: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(...withRemoved([allTag, typeTag("article"), typeTag("author"), typeTag("media")]));

  let result;
  try {
    result = await getCms().article.list({
      locale,
      page,
      pageSize: articlesPerPage,
      sort: ArticleFields.publishedOn.descending(),
      populate: ["author", "hero"],
    });
  } catch (error) {
    // FCMS2207 on `page`: the page is deeper than the host reads, so it counts as one past the last.
    if (error instanceof FluentCmsProblem && error.code === "FCMS2207" && error.errors.some((e) => e.path === "page")) {
      return { articles: [], hasNext: false };
    }
    throw error;
  }
  return { articles: result.items, hasNext: Boolean(result.nextCursor) };
}

export async function getArticle(locale: Locale, slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(...withRemoved([allTag, typeTag("author"), typeTag("tag"), typeTag("media")]));

  const article = await readArticle(locale, slug);
  if (!article) {
    // Any article may take this slug, so each publish undoes the "not found".
    cacheTag(...withRemoved([typeTag("article")]));
    return null;
  }
  cacheTag(...withRemoved([wholeTypeTag("article"), entryTag(article.id)]));

  const [references, others] = await Promise.all([readBodyReferences(article.body, locale), readOtherAddresses(article.id, locale)]);
  cacheTag(...withRemoved(references.tags));
  const addresses: Addresses = { ...others, [locale]: { slug, contentLocale: contentLocaleOf(article, locale) } };
  return { article, images: references.images, links: references.links, addresses };
}

async function readArticle(locale: Locale, slug: string): Promise<Article | null> {
  // The client refuses these two as path segments.
  if (slug === "." || slug === "..") {
    return null;
  }
  try {
    return await getCms().article.getBy("slug", slug, { locale, populate: ["author", "tags", "hero", "sections"] });
  } catch (error) {
    // FCMS2204: the value from the URL is not shaped like a slug, so no article can have it.
    if (isNotFound(error) || (error instanceof FluentCmsProblem && error.code === "FCMS2204")) {
      return null;
    }
    throw error;
  }
}

// The address of the article in each other locale. A slug that fell back to another locale is no translation.
async function readOtherAddresses(id: string, locale: Locale) {
  const addresses: Addresses = {};
  await Promise.all(
    locales
      .filter((other) => other !== locale)
      .map(async (other) => {
        const address = (await readAddresses(other, id)).get(id);
        if (address) {
          addresses[other] = { slug: address.slug, contentLocale: address.contentLocale };
        }
      }),
  );
  return addresses;
}

// The address in the locale of every published article, or of one. The host says of a field whether it fell back only when
// it is asked for the field, and only an empty body can have fallen back, so no other body is read.
async function readAddresses(locale: Locale, id?: string): Promise<Map<string, DatedAddress>> {
  const addresses = new Map<string, DatedAddress>();
  const reads = [
    { body: ArticleFields.body.isNotNull(), fields: ["slug", "updatedAt"] },
    { body: ArticleFields.body.isNull(), fields: ["slug", "updatedAt", "body"] },
  ];
  for (const { body, fields } of reads) {
    const filter = id === undefined ? body : and({ kind: "field", path: "id", operator: "eq", value: id } satisfies FieldFilter, body);
    let cursor: string | undefined;
    do {
      const result = await getCms().article.list({ filter, fields, locale, cursor, pageSize: 100 });
      for (const entry of result.items) {
        if (entry.slug && !entry.fallbacks?.slug) {
          addresses.set(entry.id, { slug: entry.slug, contentLocale: contentLocaleOf(entry, locale), updatedAt: entry.updatedAt });
        }
      }
      cursor = result.nextCursor ?? undefined;
      if (id !== undefined && result.items.length > 0) {
        return addresses;
      }
    } while (cursor);
  }
  return addresses;
}

// Every published article with its address in each locale that has one, for the sitemap.
export async function listAddresses(): Promise<ListedArticle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(...withRemoved([allTag, typeTag("article")]));

  const articles = new Map<string, ListedArticle>();
  for (const locale of locales) {
    for (const [id, address] of await readAddresses(locale)) {
      articles.set(id, { ...articles.get(id), [locale]: address });
    }
  }
  return [...articles.values()];
}
