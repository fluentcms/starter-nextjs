// The webhook revalidates `<type>` and `<type>:<documentId>`, so every cached read is tagged with these names. It
// revalidates `*`, which every cached read carries, when a delivery names more types than it revalidates one by one.
export const allTag = "*";

export function typeTag(type: string): string {
  return type;
}

export function entryTag(type: string, id: string): string {
  return `${type}:${id}`;
}
