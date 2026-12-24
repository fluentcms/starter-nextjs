import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { buildPlaceholder, isLocale } from "@/lib/locales";
import { listMetadata } from "@/lib/seo";
import { siteOrigin } from "@/lib/site-origin";

export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return [{ page: buildPlaceholder }];
}

type Props = { params: Promise<{ locale: string; page: string }> };

function isPageNumber(page: string): boolean {
  return /^[1-9]\d{0,5}$/.test(page);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, page } = await params;
  return isLocale(locale) && isPageNumber(page) ? listMetadata(siteOrigin(), locale, Number(page)) : {};
}

export default async function ArticlesPageNumber({ params }: Props) {
  const { locale, page } = await params;
  if (!isLocale(locale) || !isPageNumber(page)) {
    notFound();
  }
  return <ArticleList locale={locale} page={Number(page)} />;
}
