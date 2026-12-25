import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/article-view";
import { LocaleSwitch } from "@/components/locale-switch";
import { exitHref, PreviewBanner } from "@/components/preview-banner";
import { PreviewBridge } from "@/components/preview-bridge";
import { adminOrigin } from "@/lib/admin-origin";
import { getArticle } from "@/lib/articles";
import { buildPlaceholder, isLocale, type Locale } from "@/lib/locales";
import { toOpenGraphImage } from "@/lib/media";
import { slugFromParam } from "@/lib/paths";
import { loadDraft } from "@/lib/preview";
import { articleLinks } from "@/lib/seo";
import { siteOrigin } from "@/lib/site-origin";
import { textsOf } from "@/lib/texts";

export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return [{ slug: buildPlaceholder }];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

// Draft Mode is off while the route is prerendered, so the static result never reaches the draft branch below; a request
// in Draft Mode skips that result and renders here, reading cookies and the draft uncached.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) {
    return {};
  }
  // No second read of the draft for its title: generateMetadata and the page do not share a React cache.
  if ((await draftMode()).isEnabled) {
    return { title: textsOf(locale).draftTitle, robots: { index: false, follow: false } };
  }
  const found = await getArticle(locale, slugFromParam(slug));
  if (!found) {
    return {};
  }
  const { seo, hero, publishedOn } = found.article;
  const title = seo?.metaTitle || found.article.title || undefined;
  const description = seo?.metaDescription || undefined;
  const alternates = articleLinks(siteOrigin(), locale, found.addresses);
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "article",
      title,
      description,
      url: alternates.canonical,
      publishedTime: publishedOn ?? undefined,
      images: toOpenGraphImage(hero),
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  if ((await draftMode()).isEnabled) {
    return <DraftArticle locale={locale} slug={slugFromParam(slug)} />;
  }
  const found = await getArticle(locale, slugFromParam(slug));
  if (!found) {
    notFound();
  }
  return (
    <>
      <LocaleSwitch current={locale} addresses={found.addresses} />
      <ArticleView article={found.article} images={found.images} links={found.links} locale={locale} />
    </>
  );
}

async function DraftArticle({ locale, slug }: { locale: Locale; slug: string }) {
  const draft = await loadDraft(locale, slug);
  const texts = textsOf(locale);
  if (draft.state === "expired") {
    return (
      <PreviewBanner href={exitHref(locale, slug)} locale={locale}>
        {texts.draftExpired}
      </PreviewBanner>
    );
  }
  if (draft.state === "elsewhere") {
    return (
      <PreviewBanner href={exitHref(locale, slug)} locale={locale}>
        {texts.draftElsewhere}{" "}
        <a href={draft.path} className="underline">
          {texts.openDraft}
        </a>
      </PreviewBanner>
    );
  }
  const origin = adminOrigin();
  const { article, images, links, session, address } = draft;
  return (
    <>
      <PreviewBanner href={exitHref(locale, address)} locale={locale} />
      {origin && <PreviewBridge adminOrigin={origin} entry={{ type: "article", id: session.id, locale }} />}
      <ArticleView article={article} images={images} links={links} locale={locale} />
    </>
  );
}
