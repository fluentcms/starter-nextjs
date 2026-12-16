import { FluentCmsProblem } from "@fluentcms/client";
import type { NextRequest } from "next/server";
import { isLocale } from "@/lib/locales";
import { articlePath, articlesPath, draftPath } from "@/lib/paths";
import { addressOf, endPreview, isSlug, parseSession, proveSession, startPreview } from "@/lib/preview";

function refuse(message: string, status: number) {
  return new Response(message, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });
}

// A relative Location, so that no Host header can make it absolute; every path here is built from validated values.
function goTo(path: string) {
  return new Response(null, { status: 307, headers: { Location: path, "Cache-Control": "no-store" } });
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

// The admin opens the template, /api/preview?token=…&id=…&locale=…&slug=…, in its frame for the draft, and the same
// template without `token` (the host's `publishedUrl`) for the published page.
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const locale = query.get("locale") ?? "";
  if (!query.has("token")) {
    if (!isLocale(locale)) {
      return refuse("The preview link is malformed.", 400);
    }
    await endPreview();
    const slug = query.get("slug");
    return goTo(isSlug(slug) ? articlePath(locale, slug) : articlesPath(locale));
  }

  const session = parseSession({ token: query.get("token"), id: query.get("id"), locale });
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
