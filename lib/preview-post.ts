import { readBody } from "./body";

// What the host puts in the address where the template says {token:post}: the admin posts the token itself.
export const postedToken = "posted";

// A token has to fit a cookie of 4 KB.
const maxFormBytes = 16 * 1024;

// The admin opens a preview in its frame. A form posted from anywhere else would start one on the site itself.
export function isFramed(request: Request): boolean {
  const destination = request.headers.get("sec-fetch-dest");
  return destination === "iframe" || destination === "frame";
}

// Null for a body that is not a form with one token, or that is over the limit.
export async function readPostedToken(request: Request): Promise<string | null> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/x-www-form-urlencoded") {
    return null;
  }
  const body = await readBody(request, maxFormBytes);
  const tokens = body ? new URLSearchParams(new TextDecoder().decode(body)).getAll("token") : [];
  return tokens.length === 1 ? tokens[0] : null;
}
