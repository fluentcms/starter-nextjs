# AGENTS.md

Instructions for a coding agent working in this project, a site made from [starter-nextjs](https://github.com/fluentcms/starter-nextjs). [README.md](README.md) has the same ground in more detail.

It is a Next.js 16 app (App Router, TypeScript, Tailwind CSS v4, Node 26) that reads published content of a [FluentCMS](https://github.com/fluentcms/FluentCMS) host through its Delivery API with `@fluentcms/client`. It previews drafts inside the FluentCMS admin and revalidates its cache when the host's webhook says so. Its pages are those of the Blog sample's articles.

## Layout

| Path | Holds |
| --- | --- |
| `app/[locale]/` | the pages: the article list, its further pages and an article, with loading, not-found and error states |
| `app/api/preview/`, `app/api/preview/exit/` | the start and the end of a draft preview |
| `app/api/revalidate/` | the webhook's target |
| `app/global-not-found.tsx` | the 404 of an address no route has, and of those the proxy refuses |
| `components/` | the React components, among them the preview banner and the bridge to the admin |
| `app/sitemap.xml/`, `app/sitemaps/`, `app/robots.ts` | `/sitemap.xml`, its files past 50,000 URLs, and `/robots.txt` |
| `lib/cms.ts`, `lib/articles.ts` | the CMS client and the cached reads |
| `lib/retry.ts`, `lib/concurrency.ts` | the second try after a 429 or 503, and the limit of parallel reads |
| `lib/rich-text.ts`, `lib/references.ts` | what a rich text names by id and the ids of its headings; the reads of those images and links |
| `lib/texts.ts` | the texts of the interface, per locale |
| `lib/tags.ts` | the cache tags of the reads |
| `lib/media.ts` | the images: `srcset`, the original as fallback, the Open Graph image |
| `lib/seo.ts` | canonical URLs and `hreflang` links, and which page is a copy from a fallback locale |
| `lib/sitemap.ts` | the URLs and the XML of the sitemap |
| `lib/locales.ts`, `lib/root-locale.ts`, `lib/paths.ts` | the locales, the locale of the address for files without params, the paths of the pages, and the paths the proxy refuses |
| `lib/href.ts` | the links an author may write |
| `lib/admin-origin.ts`, `lib/site-origin.ts` | the settings that hold an origin, checked |
| `lib/preview.ts`, `lib/preview-post.ts` | the preview session and its draft; the token that the admin posts |
| `lib/webhook.ts`, `lib/deliveries.ts` | the signature check, and the tags a delivery revalidates |
| `lib/body.ts` | the body of a request, up to a limit |
| `cms/` | the types generated from the host's schema |
| `Dockerfile` | the image, from the standalone output |
| `proxy.ts` | the 404 for a path in another letter case, an unknown locale or a slug that cannot be one, and the response headers set per request: `frame-ancestors` and `Referrer-Policy` |
| `instrumentation.ts` | the warning at server start for a malformed `FLUENTCMS_ADMIN_ORIGIN` or `FLUENTCMS_SITE_ORIGIN` |
| `tests/` | the tests of `lib/`; `hooks.mjs` lets Node resolve the imports as the bundler does |
| `scripts/generate.mjs` | what `npm run cms:generate` runs |

## Commands

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run cms:generate -- --host <host project folder>
npm run cms:generate -- --url <host origin>
```

`cms:generate` needs the .NET 10 SDK. The `--url` form reads a management key from `FLUENTCMS_TOKEN`. Add `--check` to fail on a stale file without writing it. Run lint, type-check, tests and build before you say a change works. The tests run on Node's own runner, which takes no JSX: a function to test goes into `lib/`, in a module that calls no API of Next.js as it loads. The server reads `.env.local`, made from `.env.example`.

## Rules that are easy to break

- `cms/fluentcms.ts` is generated. Never edit it; change the content types on the host and generate it again.
- The CMS client and every key, token and secret stay in modules that only the server runs. A module that reads one imports `server-only`, as `lib/cms.ts` does, and no variable gets the `NEXT_PUBLIC_` prefix.
- Every cached read carries its tags from `lib/tags.ts`, for each type it populates and `media` when it shows an asset, or the webhook cannot reach it. It carries `allTag` (`*`) too, which the webhook revalidates past 100 tags. Pass them through `withRemoved`, or a removed entry is served once more.
- A text of the interface goes into `lib/texts.ts` in every locale, never into a component.
- Nothing reads the host at build time: `next build` must pass with no `.env.local` and no host. Read the host inside `use cache` or after `connection()`, and call `getCms()` there, not at module level.
- An absolute URL of the site is built from `siteOrigin()`, never from the request: pages are cached, so a forged `Host` header would be stored.
- The preview route proves the token by reading the draft before it turns Draft Mode on, and redirects with 303, since a 307 would post the token to the page. A preview token is never sent together with the key, and never logged.
- The webhook route verifies the signature over the raw bytes before it parses them.
- Every dependency is pinned to an exact version. Do not add one without saying so.
- Facts about Next.js come from the documentation of the installed version in `node_modules/next/dist/docs/`, not from memory.

## More

- [README.md](README.md) of this project
- [The frontend guide of FluentCMS](https://github.com/fluentcms/FluentCMS/blob/main/docs/agents/frontend.md)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
