import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/article-view";
import { LocaleSwitch } from "@/components/locale-switch";
import { getArticle } from "@/lib/articles";
import { buildPlaceholder, isLocale } from "@/lib/locales";
import { slugFromParam } from "@/lib/paths";

export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return [{ slug: buildPlaceholder }];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = isLocale(locale) ? await getArticle(locale, slugFromParam(slug)) : null;
  if (!found) {
    return {};
  }
  const { seo, title } = found.article;
  return { title: seo?.metaTitle || title, description: seo?.metaDescription || undefined };
}

export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const found = await getArticle(locale, slugFromParam(slug));
  if (!found) {
    notFound();
  }
  return (
    <>
      <LocaleSwitch current={locale} slugs={found.alternates} />
      <ArticleView article={found.article} images={found.images} locale={locale} />
    </>
  );
}
