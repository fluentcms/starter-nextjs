import type { Image } from "@/lib/media";

// The width of an image in one of `columns` equal columns of the page, which is max-w-2xl less its px-6 (app/[locale]/layout.tsx).
export function columnSizes(columns = 1): string {
  return `(min-width: 672px) ${Math.round(624 / columns)}px, calc((100vw - 48px) / ${columns})`;
}

type Props = { image: Image; alt?: string; title?: string; className?: string; sizes?: string; eager?: boolean };

// A plain <img>: the host makes the widths, and next/image takes no srcset. `eager` is for the largest image of the first
// screen, which the browser would otherwise start to load only after the layout.
export function CmsImage({ image, alt, title, className, sizes = columnSizes(), eager = false }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      sizes={image.srcSet && sizes}
      srcSet={image.srcSet}
      src={image.src}
      alt={alt ?? image.alt}
      title={title}
      width={image.width}
      height={image.height}
      className={className}
    />
  );
}
