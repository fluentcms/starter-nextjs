import type { Article, Author, Tag } from "@/cms/fluentcms";
import { populated } from "@/lib/articles";
import type { Locale } from "@/lib/locales";
import { toImage, type Image } from "@/lib/media";
import { CmsImage } from "./cms-image";
import { PublishDate } from "./publish-date";
import { RichText } from "./rich-text";
import { Sections } from "./sections";

type Props = { article: Article; images: Record<string, Image>; links: Record<string, string>; locale: Locale };

// Takes the article as an object, however it was read. `images` are those of the media nodes of the body, and `links` the
// paths of its entry links.
export function ArticleView({ article, images, links, locale }: Props) {
  const hero = toImage(article.hero);
  const author = populated<Author>(article.author);
  const tags = (article.tags ?? []).map((tag) => populated<Tag>(tag)).filter((tag) => tag !== null);

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{article.title}</h1>
        <p className="flex gap-3 text-sm text-gray-600">
          {author?.name && <span>{author.name}</span>}
          {article.publishedOn && <PublishDate value={article.publishedOn} locale={locale} />}
        </p>
      </header>
      {hero && <CmsImage image={hero} eager className="h-auto w-full rounded" />}
      <RichText value={article.body} images={images} links={links} />
      <Sections sections={article.sections} />
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {tags.map((tag) => (
            <li key={tag.id} className="rounded-full bg-gray-100 px-3 py-1">
              {tag.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
