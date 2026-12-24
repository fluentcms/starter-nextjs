import { adminOrigin } from "./lib/admin-origin";
import { siteOrigin } from "./lib/site-origin";

// Runs once as the server starts. A malformed FLUENTCMS_ADMIN_ORIGIN fails closed (frame-ancestors 'self', no preview
// messages) and a malformed FLUENTCMS_SITE_ORIGIN counts as unset, so each is said here once rather than per request.
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  if (process.env.FLUENTCMS_ADMIN_ORIGIN?.trim() && !adminOrigin()) {
    console.warn(
      "FLUENTCMS_ADMIN_ORIGIN is not an origin, so the admin cannot frame the site or speak to the preview. " +
        "Expected https://host[:port]: lowercase, no default port, no path, an IDN host in punycode.",
    );
  }
  if (process.env.FLUENTCMS_SITE_ORIGIN?.trim() && !siteOrigin()) {
    console.warn(
      "FLUENTCMS_SITE_ORIGIN is not an origin, so the pages have no canonical URL and there is no sitemap. " +
        "Expected https://host[:port]: lowercase, no default port, no path, an IDN host in punycode.",
    );
  }
}
