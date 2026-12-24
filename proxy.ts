import { NextResponse, type NextRequest } from "next/server";
import { adminOrigin } from "./lib/admin-origin";
import { isLocale, locales } from "./lib/locales";
import { isSlug, slugFromParam } from "./lib/paths";

// Next.js stores a page under the path of the request, and on Windows and macOS /FR/articles and /fr/articles are one file.
// So a path in another letter case is refused before it renders, as is a slug that no article can have.
function isRefused(pathname: string): boolean {
  const [locale, section, ...rest] = pathname.split("/").filter(Boolean).map(slugFromParam);
  if (locale === undefined) {
    return false;
  }
  if (!isLocale(locale)) {
    return locales.some((known) => known.toLowerCase() === locale.toLowerCase());
  }
  return section === "articles" && rest.length === 1 && !isSlug(rest[0]);
}

// Response headers are set here rather than in next.config.ts, whose headers() are fixed at build time: the admin's origin
// is read per request. Every page may be framed by the admin alone, since its pane shows the published page too.
export function proxy(request: NextRequest) {
  // No route has this path, so it answers 404.
  const response = isRefused(request.nextUrl.pathname) ? NextResponse.rewrite(new URL("/not-found", request.url)) : NextResponse.next();
  response.headers.set("Content-Security-Policy", `frame-ancestors ${adminOrigin() ?? "'self'"}`);
  if (request.nextUrl.pathname.startsWith("/api/preview") || request.cookies.has("__prerender_bypass")) {
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
