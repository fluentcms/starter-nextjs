import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { isLocale } from "@/lib/locales";

// The first request waits for the page, so that a 404 keeps its status, and later requests are served from the cache.
export const ensureStatic = "navigation";
export const instant = false;

export const metadata: Metadata = { title: "Articles" };

export default async function ArticlesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return <ArticleList locale={locale} page={1} />;
}
