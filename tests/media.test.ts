import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { MediaReference } from "@fluentcms/client";
import { toImage, toOpenGraphImage } from "../lib/media";

function asset(change: Partial<MediaReference> = {}, widths: number[] = [320, 640, 1280, 1600]): MediaReference {
  return {
    id: "1",
    type: "media",
    mimeType: "image/png",
    width: 1600,
    height: 900,
    alt: "A hero",
    urls: { original: "/media/1/original/a.png?sig=o", sources: widths.map((width) => ({ url: `/media/1/a.png?w=${width}&sig=s`, width })) },
    ...change,
  };
}

const at = (width: number) => `https://cms.example.com/media/1/a.png?w=${width}&sig=s`;
const original = "https://cms.example.com/media/1/original/a.png?sig=o";

beforeEach(() => {
  process.env.FLUENTCMS_URL = "https://cms.example.com";
});

test("an image has a srcset of the widths the host makes, and the widest up to 1280 as its source", () => {
  assert.deepEqual(toImage(asset()), {
    src: at(1280),
    srcSet: `${at(320)} 320w, ${at(640)} 640w, ${at(1280)} 1280w, ${at(1600)} 1600w`,
    alt: "A hero",
    width: 1600,
    height: 900,
  });
  assert.equal(toImage(asset({}, [1920, 2400]))?.src, at(1920));
});

test("an image without sources is the original", () => {
  const urls = [{ original: "/media/1/original/a.png?sig=o" }, { original: "/media/1/original/a.png?sig=o", sources: [] }, asset({}, []).urls];
  for (const value of urls) {
    assert.deepEqual(toImage(asset({ urls: value })), { src: original, alt: "A hero", width: 1600, height: 900 });
  }
});

test("a file that is not an image is not drawn", () => {
  for (const mimeType of ["application/pdf", "video/mp4", "text/html"]) {
    assert.equal(toImage(asset({ mimeType })), null, mimeType);
    assert.equal(toOpenGraphImage(asset({ mimeType })), undefined, mimeType);
  }
  assert.ok(toImage(asset({ mimeType: "IMAGE/PNG" })));
  assert.ok(toImage(asset({ mimeType: undefined })));
});

test("no asset, one that was not populated and a private one are not drawn", () => {
  for (const media of [null, undefined, asset({ urls: undefined }), asset({ urls: null })]) {
    assert.equal(toImage(media), null);
  }
});

test("a host under a path keeps it in the addresses", () => {
  process.env.FLUENTCMS_URL = "https://example.com/cms";
  assert.equal(toImage(asset({}, []))?.src, "https://example.com/cms/media/1/original/a.png?sig=o");
});

test("the Open Graph image is the width nearest 1200, with its own size", () => {
  assert.deepEqual(toOpenGraphImage(asset()), { url: at(1280), width: 1280, height: 720, alt: "A hero" });
  assert.deepEqual(toOpenGraphImage(asset({ alt: null }, [])), { url: original, alt: undefined });
});

test("an image without a recorded size has none, rather than a guess", () => {
  const image = toImage(asset({ width: null, height: null }));
  assert.equal(image?.width, undefined);
  assert.equal(image?.height, undefined);
  assert.equal(toOpenGraphImage(asset({ width: null, height: null }))?.height, undefined);
});

test("an SVG is drawn, and is no Open Graph image", () => {
  const svg = asset({ mimeType: "image/svg+xml", width: null, height: null }, []);
  assert.equal(toImage(svg)?.src, original);
  assert.equal(toOpenGraphImage(svg), undefined);
});
