import type { NextConfig } from "next";
import { defaultLocale, locales } from "./lib/locales";

const localePath = `/:locale(${locales.join("|")})`;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/", destination: `/${defaultLocale}/articles`, permanent: false },
      { source: localePath, destination: "/:locale/articles", permanent: false },
      { source: `${localePath}/articles/page/1`, destination: "/:locale/articles", permanent: false },
    ];
  },
};

export default nextConfig;
