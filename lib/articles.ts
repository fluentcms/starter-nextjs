import "server-only";
import { FluentCmsProblem, type Reference } from "@fluentcms/client";
import { cacheLife, cacheTag } from "next/cache";
import { ArticleFields, type Article, type Author, type Tag } from "@/cms/fluentcms";
import { getCms } from "./cms";
import { locales, type Locale } from "./locales";
import { readBodyImages } from "./media";
import { contentLocaleOf, type Address, type Addresses } from "./seo";
import { allTag, entryTag, typeTag } from "./tags";

export const articlesPerPage = 10;

export function populated<T extends Author | Tag>(relation: T | Reference | null | undefined): T | null {
  return relation && "name" in relation ? (relation as T) : null;
}

// The code tells a problem of the API from the 404 of a wrong FLUENTCMS_URL, which must show as an error.
function isNotFound(error: unknown): boolean {
  return error instanceof FluentCmsProblem && error.status === 404 && error.code !== undefined;
}

function tagEntries(article: Article) {
  const tags = [entryTag("article", article.id)];
  if (article.author) {
    tags.push(entryTag("author", article.author.id));
  }
  for (const tag of article.tags ?? []) {
    tags.push(entryTag("tag", tag.id));
  }
  cacheTag(...tags);
}

export async function listArticles(locale: Locale, page: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(allTag, typeTag("article"), typeTag("author"), typeTag("media"));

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
  result.items.forEach(tagEntries);
  return { articles: result.items, hasNext: Boolean(result.nextCursor) };
}

export async function getArticle(locale: Locale, slug: string) {
  "use cache";
  cacheLife("hours");
  // Tagged before the read, so that a later publish also undoes a cached "not found".
  cacheTag(allTag, typeTag("article"), typeTag("author"), typeTag("tag"), typeTag("media"));

  // The client refuses these two as path segments.
  if (slug === "." || slug === "..") {
    return null;
  }

  let article: Article;
  try {
    article = await getCms().article.getBy("slug", slug, { locale, populate: ["author", "tags", "hero", "sections"] });
  } catch (error) {
    // FCMS2204: the value from the URL is not shaped like a slug, so no article can have it.
    if (isNotFound(error) || (error instanceof FluentCmsProblem && error.code === "FCMS2204")) {
      return null;
    }
    throw error;
  }
  tagEntries(article);

  const [images, others] = await Promise.all([readBodyImages(article.body, locale), readOtherAddresses(article.id, locale)]);
  const addresses: Addresses = { ...others, [locale]: { slug, contentLocale: contentLocaleOf(article, locale) } };
  return { article, images, addresses };
}

// The address of the article in each other locale. A slug that fell back to another locale is no translation. The body is
// read for what the host says of its fallback, which it says of the fields it is asked for only.
async function readOtherAddresses(id: string, locale: Locale) {
  const addresses: Addresses = {};
  await Promise.all(
    locales
      .filter((other) => other !== locale)
      .map(async (other) => {
        try {
          const entry = await getCms().article.get(id, { locale: other, fields: ["slug", "body"] });
          if (entry.slug && !entry.fallbacks?.slug) {
            addresses[other] = { slug: entry.slug, contentLocale: contentLocaleOf(entry, other) };
          }
        } catch (error) {
          if (!isNotFound(error)) {
            throw error;
          }
        }
      }),
  );
  return addresses;
}

export type ListedArticle = Partial<Record<Locale, Address & { updatedAt: string }>>;

// Every published article with its address in each locale that has one, for the sitemap.
export async function listAddresses(): Promise<ListedArticle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(allTag, typeTag("article"));

  const articles = new Map<string, ListedArticle>();
  for (const locale of locales) {
    // Only an empty body can have fallen back, so no other is read.
    const reads = [
      { filter: ArticleFields.body.isNotNull(), fields: ["slug", "updatedAt"] },
      { filter: ArticleFields.body.isNull(), fields: ["slug", "updatedAt", "body"] },
    ];
    for (const read of reads) {
      let cursor: string | undefined;
      do {
        const result = await getCms().article.list({ ...read, locale, cursor, pageSize: 100 });
        for (const entry of result.items) {
          if (entry.slug && !entry.fallbacks?.slug) {
            const address = { slug: entry.slug, contentLocale: contentLocaleOf(entry, locale), updatedAt: entry.updatedAt };
            articles.set(entry.id, { ...articles.get(entry.id), [locale]: address });
          }
        }
        cursor = result.nextCursor ?? undefined;
      } while (cursor);
    }
  }
  return [...articles.values()];
}
