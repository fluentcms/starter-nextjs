import { connection } from "next/server";
import { listAddresses } from "@/lib/articles";
import { siteOrigin } from "@/lib/site-origin";
import { sitemap, sitemapUrls } from "@/lib/sitemap";

export async function GET() {
  // The origin is a setting of the running server, so the file is not made at build time.
  await connection();
  const origin = siteOrigin();
  if (!origin) {
    return new Response(null, { status: 404 });
  }
  return new Response(sitemap(origin, sitemapUrls(origin, await listAddresses())), { headers: { "Content-Type": "application/xml" } });
}
