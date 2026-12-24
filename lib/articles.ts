import "server-only";
import { FluentCmsProblem, type Reference } from "@fluentcms/client";
import { cacheLife, cacheTag } from "next/cache";
import { ArticleFields, type Article, type Author, type Tag } from "@/cms/fluentcms";
import { getCms } from "./cms";
import { locales, type Locale } from "./locales";
import { readBodyImages } from "./media";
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

  const [images, alternates] = await Promise.all([readBodyImages(article.body, locale), readAlternates(article.id, locale)]);
  return { article, images, alternates };
}

// The slug of the article in each other locale. A slug that fell back to another locale is no translation.
async function readAlternates(id: string, locale: Locale) {
  const alternates: Partial<Record<Locale, string>> = {};
  await Promise.all(
    locales
      .filter((other) => other !== locale)
      .map(async (other) => {
        try {
          const entry = await getCms().article.get(id, { locale: other, fields: ["slug"] });
          if (entry.slug && !entry.fallbacks?.slug) {
            alternates[other] = entry.slug;
          }
        } catch (error) {
          if (!isNotFound(error)) {
            throw error;
          }
        }
      }),
  );
  return alternates;
}
