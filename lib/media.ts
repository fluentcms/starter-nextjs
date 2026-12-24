import "server-only";
import { FluentCmsProblem, type MediaReference, type RichText, type RichTextNode } from "@fluentcms/client";
import { cmsUrl, getClient } from "./cms";

export interface Image {
  src: string;
  alt: string;
  width: number;
  height: number;
}

// Null for a reference that was not populated, for a file that is not an image, and for a private asset, which has no URL
// and is not proxied.
export function toImage(media: MediaReference | null | undefined): Image | null {
  const url = media?.urls?.original;
  if (!url || (media.mimeType != null && !/^image\//i.test(media.mimeType))) {
    return null;
  }
  return { src: cmsUrl(url), alt: media.alt ?? "", width: media.width ?? 1200, height: media.height ?? 675 };
}

function collectMediaIds(node: RichTextNode, ids: Set<string>) {
  if (node.type === "media" && typeof node.attrs?.mediaId === "string") {
    ids.add(node.attrs.mediaId);
  }
  node.content?.forEach((child) => collectMediaIds(child, ids));
}

// A media node of rich text holds only the id of its asset, so each asset is read for its URL.
export async function readBodyImages(body: RichText | null | undefined, locale: string): Promise<Record<string, Image>> {
  const ids = new Set<string>();
  if (body && typeof body === "object") {
    collectMediaIds(body, ids);
  }

  const images: Record<string, Image> = {};
  const client = getClient();
  await Promise.all(
    [...ids].map(async (id) => {
      try {
        const image = toImage(await client.get<MediaReference>("media", id, { locale }));
        if (image) {
          images[id] = image;
        }
      } catch (error) {
        if (!(error instanceof FluentCmsProblem && (error.status === 403 || error.status === 404))) {
          throw error;
        }
      }
    }),
  );
  return images;
}
