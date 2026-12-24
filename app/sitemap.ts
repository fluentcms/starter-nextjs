import type { MetadataRoute } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { listAddresses } from "@/lib/articles";
import { locales, type Locale } from "@/lib/locales";
import { languagesOf, listPaths, ownPaths, type Paths } from "@/lib/seo";
import { siteOrigin } from "@/lib/site-origin";

function urlsOf(origin: string, paths: Paths, updatedAt: (locale: Locale) => string | undefined): MetadataRoute.Sitemap {
  const languages = languagesOf(origin, paths);
  return locales
    .filter((locale) => paths[locale])
    .map((locale) => ({ url: origin + paths[locale], lastModified: updatedAt(locale), alternates: languages && { languages } }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The origin is a setting of the running server, so the file is not made at build time.
  await connection();
  const origin = siteOrigin();
  if (!origin) {
    notFound();
  }
  return [
    ...urlsOf(origin, listPaths(), () => undefined),
    ...(await listAddresses()).flatMap((article) => urlsOf(origin, ownPaths(article), (locale) => article[locale]?.updatedAt)),
  ];
}
