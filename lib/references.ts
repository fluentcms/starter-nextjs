import "server-only";
import { FluentCmsProblem, type FieldFilter, type RichText } from "@fluentcms/client";
import { getCms } from "./cms";
import type { Locale } from "./locales";
import { readImages, type Image } from "./media";
import { articlePath } from "./paths";
import { referencesOf } from "./rich-text";
import { entryTag, typeTag } from "./tags";

const batchSize = 50;
// Next.js keeps 128 tags of a read, so past this the page depends on the whole type.
const maxEntryTags = 40;

export interface BodyReferences {
  images: Record<string, Image>;
  // The path of each linked entry by its id; a link to an entry without a page in the locale shows as text.
  links: Record<string, string>;
  tags: string[];
}

// What a rich text names by id: its images, and the paths of the entries it links to. Articles are the only entries with a
// page; give a type of your own its path here.
export async function readBodyReferences(body: RichText | null | undefined, locale: Locale): Promise<BodyReferences> {
  const { media, entries } = referencesOf(body);
  const articles = [...(entries.get("article") ?? [])];
  const [images, links] = await Promise.all([readImages(media, locale), readArticlePaths(articles, locale)]);
  // The host leaves a link to an unpublished entry out of the body, so the first publish of that entry reaches this page
  // only when its lifetime ends.
  return { images, links, tags: articles.length > maxEntryTags ? [typeTag("article")] : articles.map(entryTag) };
}

async function readArticlePaths(ids: string[], locale: Locale): Promise<Record<string, string>> {
  const paths: Record<string, string> = {};
  for (let start = 0; start < ids.length; start += batchSize) {
    const filter: FieldFilter = { kind: "field", path: "id", operator: "in", value: ids.slice(start, start + batchSize) };
    try {
      const { items } = await getCms().article.list({ filter, locale, fields: ["slug"], pageSize: batchSize });
      for (const { id, slug, fallbacks } of items) {
        if (slug && !fallbacks?.slug) {
          paths[id] = articlePath(locale, slug);
        }
      }
    } catch (error) {
      // An id the host cannot read as one: the page shows without its links rather than not at all.
      if (!(error instanceof FluentCmsProblem && error.status === 400)) {
        throw error;
      }
    }
  }
  return paths;
}
