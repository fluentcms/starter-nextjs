import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { isLocale } from "@/lib/locales";
import { listMetadata } from "@/lib/seo";
import { siteOrigin } from "@/lib/site-origin";

// The first request waits for the page, so that a 404 keeps its status, and later requests are served from the cache.
export const ensureStatic = "navigation";
export const instant = false;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? listMetadata(siteOrigin(), locale, 1) : {};
}

export default async function ArticlesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <ArticleList locale={locale} page={1} />;
}
