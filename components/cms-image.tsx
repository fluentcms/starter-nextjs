import NextImage from "next/image";
import type { Image } from "@/lib/media";

// Unoptimized: the origin of the host is known only at run time, so next.config.ts cannot list it at build time.
export function CmsImage({ image, alt, title, className }: { image: Image; alt?: string; title?: string; className?: string }) {
  return (
    <NextImage
      src={image.src}
      alt={alt ?? image.alt}
      title={title}
      width={image.width}
      height={image.height}
      className={className}
      unoptimized
    />
  );
}
