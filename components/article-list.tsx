import Link from "next/link";
import type { Author } from "@/cms/fluentcms";
import { listArticles, populated } from "@/lib/articles";
import type { Locale } from "@/lib/locales";
import { toImage } from "@/lib/media";
import { articlePath, articlesPath } from "@/lib/paths";
import { CmsImage } from "./cms-image";
import { LocaleSwitch } from "./locale-switch";
import { PublishDate } from "./publish-date";

export async function ArticleList({ locale, page }: { locale: Locale; page: number }) {
  const { articles, hasNext } = await listArticles(locale, page);

  return (
    <>
      <LocaleSwitch current={locale} />
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">Articles</h1>
      {articles.length === 0 && (
        <p>
          {page === 1 ? (
            "No articles yet."
          ) : (
            <>
              There are no articles on this page.{" "}
              <Link href={articlesPath(locale)} className="text-blue-700 underline">
                Go to the first page
              </Link>
            </>
          )}
        </p>
      )}
      <ul className="space-y-6">
        {articles.map((article) => {
          const hero = toImage(article.hero);
          const author = populated<Author>(article.author);
          return (
            <li key={article.id} className="flex gap-4">
              {hero && <CmsImage image={hero} alt="" className="h-16 w-28 shrink-0 rounded object-cover" />}
              <div>
                <h2 className="text-lg font-semibold">
                  {article.slug ? (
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
        <nav aria-label="Pagination" className="mt-10 flex justify-between">
          {page > 1 ? (
            <Link href={articlesPath(locale, page - 1)} rel="prev" className="text-blue-700 underline">
              Previous
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link href={articlesPath(locale, page + 1)} rel="next" className="text-blue-700 underline">
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
