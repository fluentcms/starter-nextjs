import { FluentCmsProblem } from "@fluentcms/client";
import type { NextRequest } from "next/server";
import { isLocale } from "@/lib/locales";
import { articlePath, articlesPath, draftPath, isSlug } from "@/lib/paths";
import { addressOf, endPreview, parseSession, proveSession, startPreview } from "@/lib/preview";
import { isFramed, postedToken, readPostedToken } from "@/lib/preview-post";

function refuse(message: string, status: number) {
  return new Response(message, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
}

// A relative Location, so that no Host header can make it absolute; every path here is built from validated values. The
// status is 303, since a 307 would post the token to the page as well.
function goTo(path: string) {
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}

// What went wrong, for the log: never the token, and never the request's query.
function causeOf(error: unknown): string {
  if (error instanceof FluentCmsProblem) {
    return `the host answered ${error.status}${error.code ? ` (${error.code})` : ""}`;
  }
  if (error instanceof Error) {
    const code = (error.cause as { code?: unknown } | undefined)?.code;
    return `${error.name}: ${error.message}${typeof code === "string" ? ` (${code})` : ""}`;
  }
  return "an unknown error";
}

async function start(token: string | null, query: URLSearchParams) {
  const session = parseSession({ token, id: query.get("id"), locale: query.get("locale") });
  if (!session) {
    return refuse("The preview link is malformed.", 400);
  }
  let article;
  try {
    article = await proveSession(session);
  } catch (error) {
    console.error(`Preview: the token could not be checked against the FluentCMS host: ${causeOf(error)}.`);
    return refuse("The FluentCMS host could not check the preview. Try again in a moment.", 502);
  }
  if (!article) {
    return refuse("The preview token was refused for this entry and locale. Open the preview again from the admin.", 401);
  }

  await startPreview(session);
  // The address comes from the draft the token has just read, not from the `slug` parameter.
  return goTo(draftPath(session.locale, addressOf(article, session.id)));
}

// The admin opens the template, /api/preview?token=…&id=…&locale=…&slug=…, in its frame for the draft, and the same
// template without `token` (the host's `publishedUrl`) for the published page. The token is in the address where the
// template says {token}, the only form that a host before 1.4.0 knows.
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  if (!query.has("token")) {
    const locale = query.get("locale") ?? "";
    if (!isLocale(locale)) {
      return refuse("The preview link is malformed.", 400);
    }
    await endPreview();
    const slug = query.get("slug");
    return goTo(isSlug(slug) ? articlePath(locale, slug) : articlesPath(locale));
  }
  if (query.get("token") === postedToken) {
    return refuse(
      "The preview token did not reach the site: a redirect or a login in front of it dropped the form that the admin posted. The preview template needs the final address of the site's preview.",
      400,
    );
  }
  return start(query.get("token"), query);
}

// Where the template says {token:post}, the admin posts the token in a form, so that no access log holds it. The post comes
// from another site, and the token is what proves it.
export async function POST(request: NextRequest) {
  if (!isFramed(request)) {
    return refuse("A preview opens in the preview pane of the admin.", 403);
  }
  return start(await readPostedToken(request), request.nextUrl.searchParams);
}
