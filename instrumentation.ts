import { adminOrigin } from "./lib/admin-origin";

// Runs once as the server starts. A malformed FLUENTCMS_ADMIN_ORIGIN fails closed (frame-ancestors 'self', no preview
// messages), so it is said here once rather than in the proxy, which keeps no state between requests.
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.FLUENTCMS_ADMIN_ORIGIN?.trim() && !adminOrigin()) {
    console.warn(
      "FLUENTCMS_ADMIN_ORIGIN is not an origin, so the admin cannot frame the site or speak to the preview. " +
        "Expected https://host[:port]: lowercase, no default port, no path, an IDN host in punycode.",
    );
  }
}
