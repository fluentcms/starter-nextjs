import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteOrigin } from "@/lib/site-origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // The origin is a setting of the running server, so the file is not made at build time.
  await connection();
  const origin = siteOrigin();
  return { rules: { userAgent: "*", disallow: "/api/" }, sitemap: origin ? `${origin}/sitemap.xml` : undefined };
}
