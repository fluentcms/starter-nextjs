import { NextResponse, type NextRequest } from "next/server";
import { adminOrigin } from "./lib/admin-origin";

// Response headers are set here rather than in next.config.ts, whose headers() are fixed at build time: the admin's origin
// is read per request. Every page may be framed by the admin alone, since its pane shows the published page too.
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", `frame-ancestors ${adminOrigin() ?? "'self'"}`);
  if (request.nextUrl.pathname.startsWith("/api/preview") || request.cookies.has("__prerender_bypass")) {
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
