import "server-only";
import { FluentCmsProblem, type MediaReference, type MediaSource, type RichText, type RichTextNode } from "@fluentcms/client";
import { cmsUrl, getClient } from "./cms";

export interface Image {
  src: string;
  // The widths the host makes of the image; without them, as of an SVG or from a host before 1.2.0, the original is all.
  srcSet?: string;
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
  return { src: cmsUrl(url), ...toSources(media.urls?.sources), alt: media.alt ?? "", width: media.width ?? 1200, height: media.height ?? 675 };
}

// `src` is for a browser that reads no srcset: the widest up to 1280 pixels, or the narrowest.
function toSources(sources: MediaSource[] | null | undefined): { src: string; srcSet: string } | null {
  if (!sources?.length) {
    return null;
  }
  const byWidth = sources.map(({ url, width }) => ({ url: cmsUrl(url), width })).sort((a, b) => a.width - b.width);
  return {
    src: (byWidth.findLast(({ width }) => width <= 1280) ?? byWidth[0]).url,
    srcSet: byWidth.map(({ url, width }) => `${url} ${width}w`).join(", "),
  };
}

// The image of a shared link: the width nearest the 1200 pixels that readers of Open Graph ask for, or the original.
export function toOpenGraphImage(media: MediaReference | null | undefined) {
  const image = toImage(media);
  if (!image) {
    return undefined;
  }
  const alt = image.alt || undefined;
  const [source] = [...(media?.urls?.sources ?? [])].sort((a, b) => Math.abs(a.width - 1200) - Math.abs(b.width - 1200));
  if (!source) {
    return { url: image.src, alt };
  }
  return { url: cmsUrl(source.url), width: source.width, height: Math.round((image.height * source.width) / image.width), alt };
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
