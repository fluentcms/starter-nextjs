import type { RichText, RichTextNode } from "@fluentcms/client";

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function walk(node: RichTextNode | null | undefined, visit: (node: RichTextNode) => void) {
  if (!node || typeof node !== "object") {
    return;
  }
  visit(node);
  if (Array.isArray(node.content)) {
    node.content.forEach((child) => walk(child, visit));
  }
}

// What a rich text names by id: the assets of its media nodes, and the entries of its entry links by their type.
export function referencesOf(value: RichText | null | undefined): { media: Set<string>; entries: Map<string, Set<string>> } {
  const media = new Set<string>();
  const entries = new Map<string, Set<string>>();
  walk(value as RichTextNode | null | undefined, (node) => {
    if (node.type === "media" && typeof node.attrs?.mediaId === "string") {
      media.add(node.attrs.mediaId);
    }
    for (const mark of Array.isArray(node.marks) ? node.marks : []) {
      const { entryType, entryId } = mark?.type === "entryLink" ? (mark.attrs ?? {}) : {};
      if (typeof entryType === "string" && typeof entryId === "string" && idPattern.test(entryId)) {
        entries.set(entryType, (entries.get(entryType) ?? new Set()).add(entryId.toLowerCase()));
      }
    }
  });
  return { media, entries };
}

function textOf(node: RichTextNode): string {
  let text = "";
  walk(node, (child) => {
    text += child.type === "text" && typeof child.text === "string" ? child.text : "";
  });
  return text;
}

// The `id` of each heading, for a link such as `#section-2`: its words in lower case with hyphens, and a number after one
// that is taken.
export function headingIds(value: RichText | null | undefined): Map<RichTextNode, string> {
  const ids = new Map<RichTextNode, string>();
  const taken = new Set<string>();
  walk(value as RichTextNode | null | undefined, (node) => {
    if (node.type !== "heading") {
      return;
    }
    const words = textOf(node).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    const base = words || "section";
    let id = base;
    for (let number = 2; taken.has(id); number++) {
      id = `${base}-${number}`;
    }
    taken.add(id);
    ids.set(node, id);
  });
  return ids;
}
