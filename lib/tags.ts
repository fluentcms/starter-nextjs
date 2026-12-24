// The webhook revalidates `<type>` and `<type>:<documentId>`, so every cached read is tagged with these names. A read
// that shows media is tagged with `media` as a type, which a change to any asset revalidates. The webhook revalidates `*`,
// which every cached read carries, when a delivery names more types than it revalidates one by one.
export const allTag = "*";

export function typeTag(type: string): string {
  return type;
}

export function entryTag(type: string, id: string): string {
  return `${type}:${id}`;
}
