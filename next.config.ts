import type { NextConfig } from "next";
import { defaultLocale, locales } from "./lib/locales";

const localePath = `/:locale(${locales.join("|")})`;

const nextConfig: NextConfig = {
  // Set by the Dockerfile only, since `next start` does not serve this output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    globalNotFound: true,
    // Pages are stored in memory only, whose size is bounded: made-up slugs cannot fill the disk with their 404, and a
    // restart, which forgets the revalidated tags, forgets the pages too.
    isrFlushToDisk: false,
  },
  // `next dev` logs each request's URL, and the preview link holds the token.
  logging: { incomingRequests: { ignore: [/^\/api\/preview\b/] } },
  async redirects() {
    return [
      { source: "/", destination: `/${defaultLocale}/articles`, permanent: false },
      { source: localePath, destination: "/:locale/articles", permanent: false },
      { source: `${localePath}/articles/page/1`, destination: "/:locale/articles", permanent: false },
    ];
  },
};

export default nextConfig;
