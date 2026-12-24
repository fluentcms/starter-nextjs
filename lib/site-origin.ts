import { toOrigin } from "./admin-origin";

// The public origin of the site, for the URLs a search engine reads. It is never taken from the request: a page is cached,
// so a forged Host header would be stored with it. Null when it is unset or malformed, and then those URLs are left out.
export function siteOrigin(): string | null {
  return toOrigin(process.env.FLUENTCMS_SITE_ORIGIN);
}
