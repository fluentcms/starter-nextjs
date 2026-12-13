# starter-nextjs

The official Next.js frontend starter for [FluentCMS](https://github.com/fluentcms/FluentCMS), a headless CMS for .NET. It targets Next.js 16 (App Router, TypeScript, Tailwind CSS v4) and Node 24.

It lists and shows the articles of the Blog sample; the full guide comes later. The site's locales are listed in `lib/locales.ts`. Images load in the visitor's browser from `FLUENTCMS_URL`, so that address must be reachable from there.

## Commands

```bash
npm ci
cp .env.example .env.local
npm run dev
npm run build
npm start
npm run lint
npm run typecheck
```

## Environment

All are server-side.

| Variable | Use |
| --- | --- |
| `FLUENTCMS_URL` | origin of the FluentCMS host |
| `FLUENTCMS_KEY` | key of the class `delivery` |
| `FLUENTCMS_WEBHOOK_SECRET` | signing secret of the webhook |
| `FLUENTCMS_ADMIN_ORIGIN` | origin of the admin, for `frame-ancestors` and `postMessage` |

## Types

`cms/fluentcms.ts` is generated from the Blog sample; do not edit it. Generate your own host's types with the .NET 10 SDK, from the host project (or set `FLUENTCMS_HOST_DIR`):

```bash
npm run cms:generate -- --host ../MyCms
```

Or from a running host, with a management key in `FLUENTCMS_TOKEN` (the URL may also come from `FLUENTCMS_URL`):

```bash
npm run cms:generate -- --url http://localhost:5080
```

Add `--check` to fail when the file is stale.
