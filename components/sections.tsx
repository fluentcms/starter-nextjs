import type { Article } from "@/cms/fluentcms";
import { toImage } from "@/lib/media";
import { CmsImage, columnSizes } from "./cms-image";

type Section = NonNullable<Article["sections"]>[number];

function renderSection(section: Section) {
  switch (section.type) {
    case "hero": {
      const image = toImage(section.image);
      return (
        <div className="space-y-2">
          {image && <CmsImage image={image} className="h-auto w-full rounded" />}
          {section.heading && <h2 className="text-2xl font-semibold">{section.heading}</h2>}
          {section.subheading && <p className="text-gray-600">{section.subheading}</p>}
        </div>
      );
    }
    case "quote":
      return (
        <figure className="border-l-4 border-gray-300 pl-4">
          <blockquote className="italic">{section.text}</blockquote>
          {section.attribution && <figcaption className="mt-1 text-sm text-gray-600">{section.attribution}</figcaption>}
        </figure>
      );
    case "gallery": {
      const images = (section.images ?? []).map(toImage).filter((image) => image !== null);
      const columns = section.columns || 3;
      return (
        <figure>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {images.map((image, index) => (
              <CmsImage key={index} image={image} sizes={columnSizes(columns)} className="h-auto w-full rounded" />
            ))}
          </div>
          {section.caption && <figcaption className="mt-1 text-sm text-gray-600">{section.caption}</figcaption>}
        </figure>
      );
    }
    default:
      return null;
  }
}

export function Sections({ sections }: { sections: Article["sections"] }) {
  return sections?.map((section, index) => <section key={section.id ?? index}>{renderSection(section)}</section>);
}
