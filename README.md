# starter-nextjs

The official Next.js frontend starter for [FluentCMS](https://github.com/fluentcms/FluentCMS), a headless CMS for .NET. It uses Next.js 16 (App Router, TypeScript), Node 26 and Tailwind CSS v4. It shows the articles of the Blog sample: a paged list and an article page in `en` and `fr`, a draft preview inside the FluentCMS admin, and revalidation by webhook.

To get it, choose "Use this template" on GitHub and clone your new repository, or run:

```bash
npx create-next-app --example https://github.com/fluentcms/starter-nextjs my-site
```

The commands below run on Windows in PowerShell. Where a POSIX shell needs another command, both are given.

## Requirements

- Node 26 (`.nvmrc`) and npm.
- The .NET 10 SDK. A host from the template needs it. A host from the Docker image needs it for the HTTPS certificate and to generate types.
- For the Docker path, Docker with Compose.

## Run a FluentCMS host

Take one of the two paths. Keep the host in a folder of its own, outside the site.

### From the template

```bash
dotnet new install FluentCMS.Templates@1.5.0
dotnet new fluentcms -n BlogHost --sample blog
cd BlogHost
dotnet dev-certs https --trust
dotnet run
```

The host runs in the Development environment on `http://localhost:5080` and `https://localhost:5443`. The first start creates the database and the sample content.

In a second terminal, in `BlogHost`, make the first administrator. The command asks for the password twice (at least 12 characters) and prints its log lines around the prompts.

```bash
dotnet tool restore
dotnet fluentcms user create --email you@example.com --role "Super Admin" --no-build --environment Development
```

The admin is at `https://localhost:5443/admin/`.

### From the Docker image

The released image runs in the Production environment and listens on plain HTTP. In Production a webhook to a local `http` address is refused; [A local target](#a-local-target) has the local-only settings. The admin signs in over HTTPS only, so this set-up gives the host the ASP.NET Core development certificate. It is for trying the starter on your machine; see [Run with Docker](https://github.com/fluentcms/FluentCMS/blob/main/docs/docker.md) for production.

In a new folder, export the certificate and choose a password for the file:

```bash
dotnet dev-certs https --trust
dotnet dev-certs https --export-path fluentcms-cert.pfx --password <password>
```

On Linux, the container's user must be able to read the file (`chmod 644 fluentcms-cert.pfx`).

Put the same password in a file `.env` in that folder:

```ini
CERT_PASSWORD=<password>
```

Add a `compose.yaml` beside it:

```yaml
services:
  cms:
    image: ghcr.io/fluentcms/fluentcms:1.5.0
    ports:
      - "127.0.0.1:8080:8080"
      - "127.0.0.1:8443:8443"
    environment:
      FLUENTCMS_SAMPLE: blog
      FluentCms__PublicOrigin: https://localhost:8443
      FluentCms__Security__AllowGeneratedSigningKey: "true"
      FluentCms__Security__AllowUnencryptedKeyRing: "true"
      FluentCms__Admin__PreviewOrigins__0: http://localhost:3000
      Logging__Console__LogToStandardErrorThreshold: Trace
      ASPNETCORE_HTTPS_PORTS: "8443"
      ASPNETCORE_Kestrel__Certificates__Default__Path: /certs/https.pfx
      ASPNETCORE_Kestrel__Certificates__Default__Password: ${CERT_PASSWORD:?set it in .env}
    volumes:
      - fluentcms-data:/data
      - ./fluentcms-cert.pfx:/certs/https.pfx:ro
volumes:
  fluentcms-data:
```

```bash
docker compose up -d
docker compose run --rm cms fluentcms user create --email you@example.com --role "Super Admin"
```

Run the second command once `docker compose ps` shows the host as healthy. It makes the first administrator and asks for the password twice (at least 12 characters). The host is on `http://localhost:8080`, and the admin on `https://localhost:8443/admin/`.

#### Where the Docker path differs

| | Template host | Docker image |
| --- | --- | --- |
| Environment | Development | Production |
| Host and admin | `http://localhost:5080`, `https://localhost:5443/admin/` | `http://localhost:8080`, `https://localhost:8443/admin/` |
| Settings | `appsettings.Development.json` | environment variables in `compose.yaml` |
| The `fluentcms` tool | `dotnet fluentcms …` in the project | `docker compose run --rm cms fluentcms …` |
| Type generation | from the project (`--host`) | from the running host (`--url`) |
| Webhook to a site on your machine | works | [only with local-only settings](#a-local-target) |

A setting of the host is an environment variable here, with `__` between the parts of its name: `FluentCms:Admin:PreviewOrigins:0` is `FluentCms__Admin__PreviewOrigins__0`. The template host takes the same settings from `appsettings.Development.json`. After a change to `compose.yaml`, run `docker compose up -d` again.

## Delivery key and environment

The site reads the host with a key of the class `delivery`. Its role needs `content.article.read`, `content.author.read` and `content.tag.read`; the `Editor` role of a new host has them.

Template host, in `BlogHost`:

```bash
dotnet fluentcms apikey create --name site --class delivery --role Editor --no-build --environment Development
```

Docker, in the folder of `compose.yaml`:

```bash
docker compose run --rm -T cms fluentcms apikey create --name site --class delivery --role Editor
```

The key is shown once, on a line of its own that starts with `fcms_dk_`. In the site folder:

```bash
cp .env.example .env.local
```

Then fill in `.env.local`. All five variables are read on the server only.

| Variable | Template host | Docker image | Use |
| --- | --- | --- | --- |
| `FLUENTCMS_URL` | `http://localhost:5080` | `http://localhost:8080` | the host's origin |
| `FLUENTCMS_KEY` | `<key>` | `<key>` | the delivery key |
| `FLUENTCMS_WEBHOOK_SECRET` | `<secret>` | `<secret>` | the [webhook](#webhook)'s signing secret; empty until you add one |
| `FLUENTCMS_ADMIN_ORIGIN` | `https://localhost:5443` | `https://localhost:8443` | the admin's origin, for [preview](#preview) |
| `FLUENTCMS_SITE_ORIGIN` | `http://localhost:3000` | `http://localhost:3000` | the site's own public origin, for [search engines](#search-engines-and-shared-links); may stay empty |

The server reads `.env.local` when it starts, so restart it after a change.

## Run the site

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. It redirects to `/en/articles`, the list of the sample's articles. Open an article, and switch to `fr` with the language links. Images load in the visitor's browser from `FLUENTCMS_URL`; private media is not shown. An image has a `srcset` of the widths the host makes of it (`urls.sources`, from FluentCMS 1.2.0); an SVG, and any image of an older host, is the original file.

The texts of the site itself, such as "Next" and "Page not found", are in `lib/texts.ts`, for each locale.

The webhook section below is easier to check against a production build, which caches pages as a deployed site does:

```bash
npm run build
npm start
```

## Preview

A draft shows on the site inside the admin's preview pane. The host needs two settings, and the site one.

1. The host's preview origin, the origin the admin may frame. The Docker set-up above has it. For the template host, add it to `appsettings.Development.json` and restart the host:

   ```json
   {
     "FluentCms": {
       "Admin": {
         "PreviewOrigins": ["http://localhost:3000"]
       }
     }
   }
   ```

2. The preview template of `article`. In the admin, open Settings, Site settings, Preview, put this JSON in Templates and save:

   ```json
   { "article": "http://localhost:3000/api/preview?token={token:post}&id={id}&locale={locale}&slug={slug}" }
   ```

   For a deployed site, use `https://<site>` in place of `http://localhost:3000`. Name the final address: a redirect in front of the site drops the token.

   With `{token:post}` the admin posts the preview token to the site in a form, so no access log holds it. A host or an admin before FluentCMS 1.4.0 does not know it: use `{token}` there, which puts the token in the address.

3. `FLUENTCMS_ADMIN_ORIGIN` in `.env.local`: the admin's origin, exactly `https://host[:port]`, in lowercase, with no default port and no path. When the value is not an origin, the server logs a warning at start, nothing may frame the site and the preview sends no messages.

Then open an article in the admin and press Preview. The pane shows the draft with a banner, and a save refreshes it. The "Published page" switch shows the published page. "Exit preview" in the banner leaves the preview and goes to the published article, or to the list when there is none.

The admin is served over HTTPS only, so the frame is cross-site even on your machine. The preview cookies are `SameSite=None; Secure; Partitioned`. A site on plain HTTP under a host name other than `localhost` cannot be previewed.

Two limits to know about:

- The Draft Mode cookie of Next.js has one value per build. The site gives it the remaining life of the token, so the browser drops it when the token expires. Until then, or until they exit the preview, someone who opened a preview link skips the page cache. A copy of the cookie's value kept elsewhere skips the page cache until the next build, but shows no draft.
- The exit link and the published view are plain `GET` links, so another site can end a visitor's preview. It can do nothing else with them.

### Browsers

The steps above were run on Windows 11 on Arm, with the Docker image and a production build of the site in two places:

- `http://localhost:5000`, on the machine of the host.
- A public `https` address, on another site than the admin: the same build behind a Cloudflare quick tunnel. The admin stayed on `https://localhost:8443`.

| Browser | `http://localhost:5000` | Public `https` |
| --- | --- | --- |
| Chrome 159 | works | works |
| Chrome 159, third-party cookies blocked | works | works |
| Firefox 157, Enhanced Tracking Protection on Standard | works | works |
| Firefox 157, Enhanced Tracking Protection on Strict | works | works |
| Firefox 157, blocking "All cross-site cookies" (Custom) | works | does not work |
| WebKit 27.2 | does not work | does not work |

Firefox and WebKit were Playwright's builds, with Firefox's settings set as preferences. Playwright's WebKit for Windows is not Safari. A site deployed on a server was not tried.

These runs and those of Safari used a template with `{token}`. With `{token:post}`, a FluentCMS 1.4.0 host and the site on `http://localhost:3000`, preview was tried in Chromium and in Firefox 155 with their default settings, and works in both.

Safari was checked apart, on a macOS runner of GitHub (macOS 26.7 on arm64), with Safari 27.2 driven by `safaridriver`. It ran a template host, the admin on `https://localhost:5443`, and `npm start` in two places:

- `http://localhost:3000`, as set up above.
- `https://site.example.test:3443`, on another site than the admin: a name in `/etc/hosts`, with a certificate the machine trusted, behind a local proxy that ends TLS.

| Browser | `http://localhost:3000` | `https` on another site |
| --- | --- | --- |
| Safari 27.2, automated | does not work | works |

A Safari window under WebDriver starts with no cookies or other website data and does not use the settings of the person's Safari. The state of "Prevent cross-site tracking" could not be read there; what Safari did matches it on, which is its default.

What to do:

- **Firefox, blocking all cross-site cookies.** It refuses the preview cookies, also as partitioned ones, and the pane shows the published page without the banner. Set Enhanced Tracking Protection to Standard or Strict, or preview in another browser. On `http://localhost` Firefox does not count the frame as cross-site.
- **WebKit.** It blocks a plain-HTTP frame in the admin as mixed content, so the pane stays empty: serve the site over HTTPS. On the public `https` address it refused the preview cookies, so the pane showed the published page without the banner. This build takes them only while the browser already has a cookie of the site. The starter sets none besides the preview cookies, which "Published page" and "Exit preview" delete, so preview in another browser.
- **Safari.** It also blocks the plain-HTTP frame, so the pane stays empty and the admin says that the page does not answer the preview: serve the site over HTTPS, or preview a site on `http://localhost` in Chrome or Firefox. Over HTTPS on another site, it took the preview cookies because they are partitioned, with no earlier cookie of the site, and every step worked, also a new Preview after "Exit preview". It refuses a cookie in that frame that is not partitioned.

## Search engines and shared links

`FLUENTCMS_SITE_ORIGIN` is the address visitors use, exactly `https://host[:port]`, in lowercase, with no default port and no path. The site never takes it from the `Host` header of a request: pages are cached, so a forged header would be stored with them.

| | With the setting | Without it, or with a malformed value |
| --- | --- | --- |
| Canonical URL, `hreflang` links, `og:url` | on the list and on every article | left out |
| `/sitemap.xml` | the lists and every published article, in each locale that has it; past 50,000 URLs an index of `/sitemaps/1.xml` and on | 404 |
| `/robots.txt` | keeps crawlers out of `/api/` and names the sitemap | keeps crawlers out of `/api/` |
| Other Open Graph tags (title, description, and the image unless it is an SVG) | yes | yes |

The server logs a warning at start when the value is malformed. Pages are stored in memory, so the restart that a changed setting needs also drops the pages with the old tags.

When an article has no body in a locale, the host fills it from the fallback locale, and the page is a copy: a French address with an English text. The site still shows and links it. Its canonical URL is the page of the locale the text is in, and it is left out of the `hreflang` links and of the sitemap.

### Links in a text

- A link to an entry becomes a link to its article in the locale of the page, and stays plain text when there is none. The host leaves out a link to an entry that is not published, so the page shows it up to an hour after that entry's first publish, or at the next publish of its own.
- Each heading has an `id` made of its words, so an author can link to `#section-2`.
- An address without a scheme or a leading `/`, such as `other-page`, is kept as written, as FluentCMS's own renderers keep it. The browser resolves it against `/<locale>/articles/`. Write `/en/other-page` or a full address.

## Webhook

A webhook tells the site that content changed. Its target is `/api/revalidate`.

Which events to subscribe to depends on the host's output cache (`FluentCms:Delivery:Cache:OutputCache`):

- **On, the default:** subscribe to `cache.invalidated`, `content.unpublished` and `content.trashed`. The first covers every change; the other two take a removed article off the server at once (see [What a delivery does](#what-a-delivery-does)). The host sends `cache.invalidated` after it has cleared its own cache. In FluentCMS 1.0.0 a content event can arrive before that, and the site then caches the old page for hours ([fluentcms/FluentCMS#4104](https://github.com/fluentcms/FluentCMS/issues/4104)). From 1.1.0 the host sends `content.published`, `content.unpublished`, `content.trashed` and `content.restored` only after it has cleared its cache for that change; `content.purged` does not wait. On a host with several instances and the in-memory output cache, only one instance's copies are cleared, and the others serve theirs for up to `FluentCms:Delivery:Cache:OutputCacheDuration`, one minute by default.
- **Off:** no `cache.invalidated` is sent, so subscribe to `content.published`, `content.unpublished`, `content.trashed`, `content.restored`, `content.purged`, `media.updated`, `media.replaced` and `media.deleted`. The site ignores the other content and media events, which change nothing that is published.

### What a delivery does

After a change, the first request of a page still gets the old copy, and the site makes the new one behind it; the next request gets the new copy. So a page is never slow after a publish, and an outage of the host right then does not show: the old copy is served for up to a day. Once the host answers again, the new copy can take another half a minute, since Next.js waits 30 seconds after a failed try.

A removal is different: `content.unpublished`, `content.trashed`, `content.purged` and `media.deleted` drop the old copy, and the next request waits for the new one. `cache.invalidated` does not say whether something was removed, so with that event alone a removed article is served once more.

Two copies of a removed article are out of the webhook's reach. A browser or a CDN may show its own (see [Deploy](#deploy)). And a page that was being made while the delivery arrived is stored with what it had read, until its hour ends or the next delivery that names it: press "Send again" in the webhook's log if a removed article still shows.

| The delivery names | Revalidated |
| --- | --- |
| an entry (`entry:<id>` in `data.tags`, or a content event) | its page, and the lists and "not found" pages of its type; the pages of the other articles stay stored. An article page shows its author and tags, so a change of any author or tag revalidates every article. |
| a type without an entry, or the whole site (`site:<id>`), such as a change of its name or locales | every page that shows the type |
| `media:<id>` or `media-presets:<id>`: an asset, an image preset or the widths the host makes | every page that shows media |
| more than 100 tags | every page |

A 1.0.0 host does not send `data.types`, so there a change of the whole site shows when the cache lifetime ends (`cacheLife("hours")` in `lib/articles.ts`). A change in another settings area of the site sends no delivery; the starter's pages read none.

### A local target

The template host runs in Development, where an `http` target is allowed. A loopback or private address is refused in every environment unless `FluentCms:Webhooks:AllowPrivateNetworks` is on. Add it to `appsettings.Development.json`, beside the setting above, and restart the host:

```json
{
  "FluentCms": {
    "Webhooks": { "AllowPrivateNetworks": true }
  }
}
```

Leave it off on a host where not every receiver is internal.

The Docker image runs in Production. There the target must use `https`, so `http://localhost:3100/api/revalidate` is refused with 422 (`FCMS1561`). Inside the container, `localhost` is the container itself, and the name of your machine there is `host.docker.internal`. That address is private, so it needs `AllowPrivateNetworks` too, and `http` needs Development.

For local use only, change the `cms` service in `compose.yaml` like this, and run `docker compose up -d` again:

```yaml
    environment:
      ASPNETCORE_ENVIRONMENT: Development
      FluentCms__Webhooks__AllowPrivateNetworks: "true"
    # Linux only; Docker Desktop on Windows and macOS knows the name
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

Add these beside the other `environment` values; `extra_hosts` goes at the level of `image`. Run the site on your machine with `npm run build` and `npm start -- -p 3100`, and use `http://host.docker.internal:3100/api/revalidate` as the target. Port 3100 here is only an example; use the port the site listens on. On Linux with Docker Engine the name does not resolve without the `extra_hosts` line.

Do not keep these lines on a deployed host. It stays in Production, with `AllowPrivateNetworks` off and a public `https` target, such as `https://<site>/api/revalidate`. The host reports `AllowPrivateNetworks` outside Development as an insecure default. A local site can also get a public `https` address with a tunnel, which needs none of these lines. This was tried with the image above, unchanged apart from the preview origins, and `npm start` behind a Cloudflare quick tunnel.

### Add it

1. In the admin, open Settings, Webhooks, and choose "New webhook".
2. Give it a name. As the address, enter `http://localhost:3000/api/revalidate` for the template host, `http://host.docker.internal:3100/api/revalidate` for the Docker image set up as in [A local target](#a-local-target), or `https://<site>/api/revalidate`. The field's hint says `https`; a host in Development accepts `http`.
3. Under Events, select `cache.invalidated`, `content.unpublished` and `content.trashed`, then "Create the webhook".
4. The host shows the signing secret once. Press "Show value" or "Copy", put it in `.env.local` as `FLUENTCMS_WEBHOOK_SECRET`, and restart the site.
5. Press "Send a ping", then "Refresh". The list of deliveries should say "Delivered 200".

Now change an article and publish it, and load its page twice: the second load shows the change, without a rebuild.

| Answer in the delivery log | Meaning |
| --- | --- |
| 200 | handled, or an event the site ignores |
| 400 | a signed body the site cannot use |
| 401 | missing, wrong or stale signature: check the secret, and the clocks of both machines |
| 413 | body over 1 MiB |
| 500 | `FLUENTCMS_WEBHOOK_SECRET` is not set on the site |

The route checks the signature before it reads the body as JSON, and refuses a signature older or newer than five minutes. Revalidating twice does no harm, so the route is idempotent and keeps no store of `X-FluentCMS-Delivery` ids, which would not survive serverless hosting.

## Your own content types

`cms/fluentcms.ts` is generated from the Blog sample. Do not edit it; generate your host's types with the `fluentcms` tool, which needs the .NET 10 SDK.

From a template host project:

```bash
npm run cms:generate -- --host ../BlogHost
```

`FLUENTCMS_HOST_DIR` in the shell works in place of `--host`.

From a running host, which is the way with the Docker image, with a key of the class `management`:

```bash
docker compose run --rm -T cms fluentcms apikey create --name types --class management --role "Super Admin"
```

```powershell
$env:FLUENTCMS_TOKEN = "<management key>"
npm run cms:generate -- --url http://localhost:8080
```

```bash
export FLUENTCMS_TOKEN=<management key>
npm run cms:generate -- --url http://localhost:8080
```

The script reads the shell's environment, not `.env.local`. `npm run cms:generate -- --url http://localhost:8080 --check` changes nothing and fails when the file is stale.

From FluentCMS 1.5.0, types can also be [defined in the admin](https://github.com/fluentcms/FluentCMS/blob/v1.5.0/docs/runtime-content-types.md) while the host runs. After a change to them, generate the types again from the running host, with `--url`.

To show a type of your own:

1. Add the site's locales to `lib/locales.ts`, and their texts to `lib/texts.ts`. A delivery key cannot read the locales from the host.
2. Add the pages under `app/[locale]/`.
3. Add its reads beside `lib/articles.ts`, as `use cache` functions, and tag them with the tags of `lib/tags.ts`, which says which read needs which, inside `withRemoved`. The webhook can only reach a tagged read. Tag every type a read populates, and `media` when it shows a media asset. For links to its entries from rich text, give the type its path in `lib/references.ts`.
4. Give the key's role `content.<type>.read`.

## Deploy

The site runs on any host that runs Node 26:

```bash
npm ci
npm run build
npm start
```

Set the five variables in the server's environment. The build needs no FluentCMS host.

Or as a container, from the `Dockerfile`:

```bash
docker build -t my-site .
docker run -p 3000:3000 --env-file .env.production.local my-site
```

`.env.production.local` stands for a file with the five variables, which Git and the image leave out. Inside the container `localhost` is the container itself, so `FLUENTCMS_URL` needs an address that both it and the visitor's browser can reach. The image runs as a user without rights to its files, and its health check reads `/robots.txt`, which does not depend on the host.

- `npm start` speaks plain HTTP: put it behind a proxy that ends TLS. Webhooks and preview were tried behind a Cloudflare quick tunnel, which is such a proxy, on the machine of the host. A deployment on a server was not tried.
- For webhooks, the host must reach the site over `https`.
- For preview, the admin must be able to frame the site: set the preview template, the preview origin and `FLUENTCMS_ADMIN_ORIGIN` to the deployed addresses.
- For search engines, set `FLUENTCMS_SITE_ORIGIN` to the public address of the site.
- A preview template with `{token:post}` posts the token to `/api/preview`, so a proxy in front of the site has to let that `POST` through. With `{token}` the token is in the address and reaches the access log of the proxy. It reads one draft until it expires: keep the query of `/api/preview` out of that log, or restrict who reads it.
- The visitor's browser loads images from `FLUENTCMS_URL`, so that address must be public.
- The cache of `next start` belongs to one instance. A webhook delivery reaches one instance, so the others keep their old pages. Next.js 16.5.3 says that several instances need a cache that all of them share, with tag invalidation coordinated between them, and that in a serverless environment cached entries typically do not persist across requests. See `node_modules/next/dist/docs/app/guides/self-hosting.md` and the [`cacheHandlers` reference](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers). This starter configures none.
- Pages are stored in memory only (`isrFlushToDisk: false` in `next.config.ts`), 50 MB by default (`cacheMaxMemorySize`), and the least used go first. So the 404 pages of made-up addresses cannot fill the disk, and a restart starts with no stored page: each is made again on its first request, for which the host must answer.
- A read that the host refuses with 429 or 503 is sent again up to two times, after the seconds of its `Retry-After`, unless that is more than five.
- Pages are sent with `Cache-Control: s-maxage=3600, stale-while-revalidate=82800`. A CDN that follows it serves its own copy for that long, and the webhook purges no CDN: purge it on the same events, or have it not store the pages.

## Versions and updates

`@fluentcms/client` and every other direct dependency are pinned to an exact version, and `package-lock.json` is committed. Dependabot opens a pull request for updates each week, with `next` and `eslint-config-next` in one, and for the Node image of the `Dockerfile`. CI runs lint, type-check, tests and build, on Linux and on Windows, and builds the image.

`npm test` runs the tests of `tests/` with the test runner of Node, which runs TypeScript itself. They cover the functions of `lib/` that need neither Next.js nor a host.

`npm ci` warns that `eslint-plugin-import`, `eslint-plugin-jsx-a11y` and `eslint-plugin-react`, which `eslint-config-next` 16.5.3 brings in, declare ESLint up to 9. ESLint 10 is installed, and install and lint pass.

## Troubleshooting

**Port 3000 is taken.** `npm run dev` moves to another port and says so; `npm start` stops with `EADDRINUSE`. Choose a port with `npm run dev -- -p 3100` or `npm start -- -p 3100`, and use it in the preview origin, the preview template and the webhook's address.

**A published change does not show.** The first load after a publish shows the old copy; load the page again. If it stays, look at the webhook's deliveries in the admin.

**The preview pane stays empty, or shows the published page instead of the draft.** It depends on the browser and on where the site is; see [Browsers](#browsers).

**Creating the webhook fails with `FCMS1562`.** The address is loopback or private and `AllowPrivateNetworks` is off, or the host was not restarted after you set it.

**Creating the webhook fails with `FCMS1561`.** The host is not in Development, so the address must use `https`. For the Docker image, see [A local target](#a-local-target).

## License

[MIT](LICENSE)
