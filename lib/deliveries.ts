import { allTag, entryTag, typeTag } from "./tags";

const maxCacheTypes = 100;
const typePattern = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/;
const idPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
// The host's type tag is `type:<site id or "global">:<type>`; its `entry:<id>` and `site:<id>` tags name no type.
const hostTypeTag = /^type:[^:]{1,64}:([^:]+)$/;
// Its tag of an asset is `media:<id>`, and that of the presets and widths of a library `media-presets:<id>`. They come with
// no type.
const hostMediaTag = /^(media)(?:-presets)?:/;
// The events that change what the Delivery API answers. The host's other content and media events are ignored.
const contentEvents = ["content.published", "content.unpublished", "content.trashed", "content.restored", "content.purged"];
const mediaEvents = ["media.updated", "media.replaced", "media.deleted"];

export type Effect = { revalidate: string[] } | { ignored: true } | { malformed: string };

// What a signed delivery changes on the site: the tags of the cached reads to revalidate.
export function effectOf(event: string, data: Record<string, unknown>): Effect {
  if (contentEvents.includes(event)) {
    const { type, documentId } = data;
    if (typeof type !== "string" || !typePattern.test(type) || typeof documentId !== "string" || !idPattern.test(documentId)) {
      return { malformed: "Content event without a valid type and documentId." };
    }
    return { revalidate: [typeTag(type), entryTag(type, documentId)] };
  }

  if (mediaEvents.includes(event)) {
    return { revalidate: [typeTag("media")] };
  }

  if (event === "cache.invalidated") {
    const tags = Array.isArray(data.tags) ? data.tags : null;
    const named = Array.isArray(data.types) ? data.types : null;
    if (!tags && !named) {
      return { malformed: "cache.invalidated without tags or types." };
    }
    // Since 1.1.0 data.types names every type for a `site:` tag, which names none; a 1.0.0 host sends tags only.
    const candidates = [
      ...(tags ?? []).map((tag) => (typeof tag === "string" ? (hostTypeTag.exec(tag) ?? hostMediaTag.exec(tag))?.[1] : undefined)),
      ...(named ?? []),
    ];
    const types = new Set<string>();
    for (const type of candidates) {
      if (typeof type === "string" && typePattern.test(type)) {
        types.add(typeTag(type));
        if (types.size > maxCacheTypes) {
          // Past the limit the one tag of every cached read revalidates them all, so that no type is left stale.
          return { revalidate: [allTag] };
        }
      }
    }
    return { revalidate: [...types] };
  }

  return { ignored: true };
}
