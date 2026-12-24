import type { NextRequest } from "next/server";
import { getArticle } from "@/lib/articles";
import { defaultLocale, isLocale } from "@/lib/locales";
import { articlePath, articlesPath, isSlug } from "@/lib/paths";
import { endPreview } from "@/lib/preview";

// GET, since it is a plain link of the banner inside the admin's frame and only ends the visitor's own preview. The banner
// uses an <a>, never a prefetched <Link>. It goes to the published article when there is one, otherwise to the list.
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const locale = query.get("locale") ?? "";
  const slug = query.get("slug");
  await endPreview();

  let location = articlesPath(isLocale(locale) ? locale : defaultLocale);
  if (isLocale(locale) && isSlug(slug)) {
    try {
      if (await getArticle(locale, slug)) {
        location = articlePath(locale, slug);
      }
    } catch {}
  }
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });
}
