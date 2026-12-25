// The cache tags of the reads. The webhook revalidates them, so a read without them stays until its lifetime ends:
// - `*` is on every read, for a delivery that names more than the site revalidates one by one.
// - `<type>` is on a read that any entry of the type can change: a list, a slug with no entry yet, and a page that shows
//   entries of the type beside its own. `media` counts as a type, which a change to any asset revalidates.
// - `entry:<id>` and `<type>:*` are on the page of one entry: the first for a change of that entry, the second for a change
//   of the type that names no entry. So a publish leaves the pages of the other entries stored.
export const allTag = "*";

export function typeTag(type: string): string {
  return type;
}

export function wholeTypeTag(type: string): string {
  return `${type}:*`;
}

export function entryTag(id: string): string {
  return `entry:${id.toLowerCase()}`;
}

// Expired at once when something is removed, where the tag itself only turns stale. It is a tag of its own because a tag
// that turns stale after it expired is served again by Next.js, and the two deliveries come in any order.
export function removedTag(tag: string): string {
  return `removed:${tag}`;
}

export function withRemoved(tags: string[]): string[] {
  return tags.flatMap((tag) => [tag, removedTag(tag)]);
}
