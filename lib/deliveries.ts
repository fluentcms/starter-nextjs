import { allTag, entryTag, typeTag, wholeTypeTag } from "./tags";

const maxTags = 100;
const typePattern = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/;
const idPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
// The host's type tag is `type:<site id or "global">:<type>`, and its tag of an entry `entry:<id>`; `site:<id>` names neither.
const hostTypeTag = /^type:[^:]{1,64}:([^:]+)$/;
const hostEntryTag = /^entry:(.+)$/;
// Its tag of an asset is `media:<id>`, and that of the presets and widths of a library `media-presets:<id>`. They come with
// no type.
const hostMediaTag = /^(media)(?:-presets)?:/;
// The events that change what the Delivery API answers. The host's other content and media events are ignored.
const contentEvents = ["content.published", "content.restored"];
const contentRemovals = ["content.unpublished", "content.trashed", "content.purged"];
const mediaEvents = ["media.updated", "media.replaced"];
const mediaRemovals = ["media.deleted"];

export type Effect = { revalidate: string[]; removed: boolean } | { ignored: true } | { malformed: string };

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

// What a signed delivery changes on the site: the tags of the cached reads to revalidate, and whether it removes something,
// whose old copy must not be served once more.
export function effectOf(event: string, data: Record<string, unknown>): Effect {
  if (contentEvents.includes(event) || contentRemovals.includes(event)) {
    const { type, documentId } = data;
    if (typeof type !== "string" || !typePattern.test(type) || typeof documentId !== "string" || !idPattern.test(documentId)) {
      return { malformed: "Content event without a valid type and documentId." };
    }
    return { revalidate: [typeTag(type), entryTag(documentId)], removed: contentRemovals.includes(event) };
  }

  if (mediaEvents.includes(event) || mediaRemovals.includes(event)) {
    return { revalidate: [typeTag("media")], removed: mediaRemovals.includes(event) };
  }

  if (event === "cache.invalidated") {
    return effectOfInvalidation(data);
  }

  return { ignored: true };
}

function effectOfInvalidation(data: Record<string, unknown>): Effect {
  if (!Array.isArray(data.tags) && !Array.isArray(data.types)) {
    return { malformed: "cache.invalidated without tags or types." };
  }
  const tags = (Array.isArray(data.tags) ? data.tags : []).filter((tag) => typeof tag === "string");
  // Since 1.1.0 data.types names every type for a `site:` tag, which names none; a 1.0.0 host sends tags only.
  const named = (Array.isArray(data.types) ? data.types : []).filter((type) => typeof type === "string");

  const types = unique([...tags.map((tag) => hostTypeTag.exec(tag)?.[1] ?? ""), ...named].filter((type) => typePattern.test(type)));
  const entries = unique(tags.map((tag) => hostEntryTag.exec(tag)?.[1] ?? "").filter((id) => idPattern.test(id)));
  const media = tags.some((tag) => hostMediaTag.test(tag));

  // The host names every entry of a change of entries. Without one, or with the tag of a site, all entries of the types changed.
  const byEntry = entries.length > 0 && !tags.some((tag) => tag.startsWith("site:"));
  const revalidate = unique([
    ...types.flatMap((type) => (byEntry ? [typeTag(type)] : [typeTag(type), wholeTypeTag(type)])),
    ...(byEntry ? entries.map(entryTag) : []),
    ...(media ? [typeTag("media")] : []),
  ]);
  // Past the limit the one tag of every cached read revalidates them all, so that none is left stale.
  return { revalidate: revalidate.length > maxTags ? [allTag] : revalidate, removed: false };
}
