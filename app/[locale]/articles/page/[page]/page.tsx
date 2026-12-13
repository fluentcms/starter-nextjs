import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { buildPlaceholder, isLocale } from "@/lib/locales";

export const ensureStatic = "navigation";
export const instant = false;

export const metadata: Metadata = { title: "Articles" };

export function generateStaticParams() {
  return [{ page: buildPlaceholder }];
}

export default async function ArticlesPageNumber({ params }: { params: Promise<{ locale: string; page: string }> }) {
  const { locale, page } = await params;
  if (!isLocale(locale) || !/^[1-9]\d{0,5}$/.test(page)) {
    notFound();
  }
  return <ArticleList locale={locale} page={Number(page)} />;
}
