// The webhook revalidates `<type>` and `<type>:<documentId>`, so every cached read is tagged with these names.
export function typeTag(type: string): string {
  return type;
}

export function entryTag(type: string, id: string): string {
  return `${type}:${id}`;
}
