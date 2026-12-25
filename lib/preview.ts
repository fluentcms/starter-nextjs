import "server-only";
import { FluentCmsProblem } from "@fluentcms/client";
import { cookies, draftMode } from "next/headers";
import type { Article } from "@/cms/fluentcms";
import { getPreviewCms } from "./cms";
import { isLocale, locales, type Locale } from "./locales";
import type { Image } from "./media";
import { draftPath, isSlug } from "./paths";
import { readBodyReferences } from "./references";

export interface PreviewSession {
  token: string;
  id: string;
  locale: Locale;
}

export type DraftState =
  | { state: "draft"; article: Article; images: Record<string, Image>; links: Record<string, string>; session: PreviewSession; address: string }
  | { state: "elsewhere"; path: string }
  | { state: "expired" };

const sessionCookie = "fluentcms_preview";
// Draft Mode's own cookie, named in the draftMode() reference. It is set again below with the attributes of an iframe.
const bypassCookie = "__prerender_bypass";
const defaultLifetime = 600;
const longestLifetime = 86_400;

const entryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenShape = /^[A-Za-z0-9._~+/=-]+$/;

// A browser drops a cookie whose name and value pass 4096 bytes. The value is base64url (4 characters per 3 bytes, kept
// as is by the cookie's URI encoding) of the session's JSON, in which no character of a token is escaped.
const cookieLimit = 4096;
const sessionOverhead = JSON.stringify({ token: "", id: "00000000-0000-0000-0000-000000000000", locale: "" }).length + Math.max(...locales.map((locale) => locale.length));
const longestToken = Math.floor(((cookieLimit - sessionCookie.length - 1) * 3) / 4) - sessionOverhead;

export function parseSession(input: { token?: unknown; id?: unknown; locale?: unknown }): PreviewSession | null {
  const { token, id, locale } = input;
  if (typeof token !== "string" || token.length < 16 || token.length > longestToken || !tokenShape.test(token)) {
    return null;
  }
  if (typeof id !== "string" || !entryId.test(id)) {
    return null;
  }
  if (typeof locale !== "string" || !isLocale(locale)) {
    return null;
  }
  return { token, id: id.toLowerCase(), locale };
}

// The page of a draft is at its slug, or at its id while it has none; the page reads the draft by the cookie's id either way.
export function addressOf(article: Article, id: string): string {
  return isSlug(article.slug) ? article.slug : id;
}

// The host's codes for a read outside the token's entry and locale, a token that is not valid and one that has expired.
const tokenCodes = ["FCMS3028", "FCMS3029", "FCMS3030"];

// The host answers 401 for a token that is invalid or expired, 403 for one without the read, and 404 with a code for an entry
// that is gone. A 400 without a token code is the site's own query, and a 404 without a code is a wrong FLUENTCMS_URL.
export function isRefused(error: unknown): boolean {
  if (!(error instanceof FluentCmsProblem)) {
    return false;
  }
  const { status, code } = error;
  return status === 401 || status === 403 || (status === 404 && code !== undefined) || (status === 400 && code !== undefined && tokenCodes.includes(code));
}

async function readDraft(session: PreviewSession): Promise<Article> {
  return await getPreviewCms(session.token).article.get(session.id, {
    locale: session.locale,
    status: "draft",
    populate: ["author", "tags", "hero", "sections"],
  });
}

// Null when the host refuses the token for this entry and locale. Any other failure is thrown.
export async function proveSession(session: PreviewSession): Promise<Article | null> {
  try {
    return await readDraft(session);
  } catch (error) {
    if (isRefused(error)) {
      return null;
    }
    throw error;
  }
}

// What is left of the token's life, from its `exp`; the host has just accepted it, so it is read here without a check.
function lifetimeOf(token: string): number {
  try {
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as { exp?: unknown };
    if (typeof exp === "number") {
      return Math.max(1, Math.min(longestLifetime, Math.floor(exp - Date.now() / 1000)));
    }
  } catch {}
  return defaultLifetime;
}

// The admin frames the site from another site: only SameSite=None reaches the frame, and Partitioned (CHIPS) keeps the
// cookie stored where third-party cookies are blocked. Locally too, since the admin signs in over https only and
// https://localhost is another site than http://localhost; browsers take a Secure cookie from http://localhost.
function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "none" as const,
    secure: true,
    partitioned: true,
    ...(maxAge > 0 ? { maxAge } : { expires: new Date(0) }),
  };
}

function encode(session: PreviewSession): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function decode(value: string): PreviewSession | null {
  try {
    return parseSession(JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function startPreview(session: PreviewSession) {
  const maxAge = lifetimeOf(session.token);
  (await draftMode()).enable();
  const store = await cookies();
  const bypass = store.get(bypassCookie)?.value;
  if (!bypass) {
    throw new Error("Draft Mode did not set its cookie.");
  }
  store.set({ name: bypassCookie, value: bypass, ...cookieOptions(maxAge) });
  store.set({ name: sessionCookie, value: encode(session), ...cookieOptions(maxAge) });
}

// Both cookies are expired with the attributes they were set with, since a partitioned cookie is deleted only so.
export async function endPreview() {
  (await draftMode()).disable();
  const store = await cookies();
  store.set({ name: bypassCookie, value: "", ...cookieOptions(0) });
  store.set({ name: sessionCookie, value: "", ...cookieOptions(0) });
}

// Called only in Draft Mode. The draft is that of the cookie's entry, and it is shown only at its own address.
export async function loadDraft(locale: Locale, slug: string): Promise<DraftState> {
  const value = (await cookies()).get(sessionCookie)?.value;
  const session = value ? decode(value) : null;
  if (!session) {
    return { state: "expired" };
  }

  let article: Article;
  try {
    article = await readDraft(session);
  } catch (error) {
    if (isRefused(error)) {
      return { state: "expired" };
    }
    throw error;
  }

  const address = addressOf(article, session.id);
  if (session.locale !== locale || address !== slug) {
    return { state: "elsewhere", path: draftPath(session.locale, address) };
  }
  // A token reads its one entry and no media asset, so what the body names is read apart, with the key: only the public
  // assets and the published articles show.
  const { images, links } = await readBodyReferences(article.body, locale);
  return { state: "draft", article, images, links, session, address };
}
