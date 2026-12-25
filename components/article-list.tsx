import Link from "next/link";
import { notFound } from "next/navigation";
import type { Author } from "@/cms/fluentcms";
import { listArticles, populated } from "@/lib/articles";
import type { Locale } from "@/lib/locales";
import { toImage } from "@/lib/media";
import { articlePath, articlesPath, isPastLastPage } from "@/lib/paths";
import { textsOf } from "@/lib/texts";
import { CmsImage } from "./cms-image";
import { LocaleSwitch } from "./locale-switch";
import { PublishDate } from "./publish-date";

export async function ArticleList({ locale, page }: { locale: Locale; page: number }) {
  const texts = textsOf(locale);
  const { articles, hasNext } = await listArticles(locale, page);
  if (isPastLastPage(page, articles.length)) {
    notFound();
  }

  return (
    <>
      <LocaleSwitch current={locale} />
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">{texts.articles}</h1>
      {articles.length === 0 && <p>{texts.noArticles}</p>}
      <ul className="space-y-6">
        {articles.map((article) => {
          const hero = toImage(article.hero);
          const author = populated<Author>(article.author);
          // No page of this locale has a slug that fell back from another one.
          return (
            <li key={article.id} className="flex gap-4">
              {hero && <CmsImage image={hero} alt="" sizes="112px" className="h-16 w-28 shrink-0 rounded object-cover" />}
              <div>
                <h2 className="text-lg font-semibold">
                  {article.slug && !article.fallbacks?.slug ? (
                    <Link href={articlePath(locale, article.slug)} className="hover:underline">
                      {article.title ?? article.slug}
                    </Link>
                  ) : (
                    article.title
                  )}
                </h2>
                <p className="flex gap-3 text-sm text-gray-600">
                  {author?.name && <span>{author.name}</span>}
                  {article.publishedOn && <PublishDate value={article.publishedOn} locale={locale} />}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {articles.length > 0 && (page > 1 || hasNext) && (
        <nav aria-label={texts.pagination} className="mt-10 flex justify-between">
          {page > 1 ? (
            <Link href={articlesPath(locale, page - 1)} rel="prev" className="text-blue-700 underline">
              {texts.previous}
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link href={articlesPath(locale, page + 1)} rel="next" className="text-blue-700 underline">
              {texts.next}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
