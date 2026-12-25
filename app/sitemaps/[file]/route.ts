import { connection } from "next/server";
import { listAddresses } from "@/lib/articles";
import { siteOrigin } from "@/lib/site-origin";
import { sitemapFile, sitemapUrls } from "@/lib/sitemap";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  await connection();
  const { file } = await params;
  const origin = siteOrigin();
  const body = origin && sitemapFile(file, sitemapUrls(origin, await listAddresses()));
  return body ? new Response(body, { headers: { "Content-Type": "application/xml" } }) : new Response(null, { status: 404 });
}
