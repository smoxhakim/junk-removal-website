# Junk Removal Website

Marketing site + (later) admin dashboard for a Greater Boston junk removal business,
built per `PRD.md` and `ARCHITECTURE.md`. Progress is tracked in `TODO.md`.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 3.4 + shadcn/ui (Tailwind 3 setup), styled to `DESIGN.md`
- Prisma 7 + PostgreSQL on Neon (node-postgres driver adapter)
- React Hook Form + Zod
- Resend (email), Upstash Redis (rate limiting)
- Vitest (unit + integration tests)
- Vercel hosting
- Later phases: Cloudflare R2 (Phase 3), Auth.js + Twilio (Phase 4)

## Structure
```
prisma/schema.prisma      Data model — tables are added phase by phase (see ARCHITECTURE.md "Data model")
prisma/migrations/        Prisma Migrate history (applied on Vercel by `vercel-build`)
prisma.config.ts          Prisma CLI config (migration connection URL, dev seed command)
prisma/seed*.ts           Dev-only seed (`npm run db:seed`): fictional data, local-only guard, database
                          writes (refuse-or-upsert, one transaction), entry point
DESIGN.md                 Design system spec (tokens, fonts, layout, components, motion)
src/app/                  Pages + route handlers (App Router)
src/app/layout.tsx        Shared layout: skip link, header, footer, mobile call bar; reads the
                          BusinessProfile at build time and revalidates hourly (pages stay static)
src/lib/cached-read.ts    Every public-page database read goes through Next's data cache (hourly,
                          tags `business-profile`, `services`, `service-areas` for revalidateTag)
src/app/globals.css       Design tokens (light, dark, data-theme), base styles, brick texture, motion
src/app/fonts.ts          Bricolage Grotesque + Source Sans 3 via next/font
src/app/dev/design-system/ /dev/design-system: every component and state in light and dark
                          (development only: 404 + noindex in production)
src/app/api/leads/        POST /api/leads — quote request intake (Phase 1, task 8)
src/components/ui/        Base components (shadcn/ui "new-york", Tailwind 3, restyled to DESIGN.md):
                          button, badge, alert, card, input, textarea, label, field-error
src/components/site/      Site chrome: header, footer, call bar, wordmark, nav, phone links, call button
src/components/home/      Homepage sections: hero (+ quote panel, trust facts), how it works,
                          services, where we work, the crew, closing call to action
src/app/services/         /services (every service with a page) and /services/[slug] (one page per
                          active Service row; see "Service pages" below)
src/components/services/  Service page sections: hero, about, how it works, what goes and what
                          stays, pricing (the page also reuses homepage sections)
src/components/markdown.tsx  Owner Markdown (Service.longDescription, pricingGuidance) as escaped
                          React elements: a small fixed subset, never HTML
src/components/           Layout and design pieces: container, section, photo-slot,
                          brick-background, reveal
src/lib/                  Shared server utilities (Prisma client, validation schemas, cached
                          loaders for the business profile, trust facts, services, towns and the
                          services menu, `cn`); site.ts holds DB-free constants and view types
src/lib/home-content.ts   Homepage content only the owner can supply (hero photo, crew intro and
                          portraits); null until supplied, shown as marked placeholders
src/lib/service-content.ts  "What goes / what stays" lists per service (owner facts, no Service
                          column yet); empty until supplied, shown as a marked placeholder
src/generated/prisma/     Generated Prisma client (gitignored, built by `prisma generate`)
components.json           shadcn/ui config for Tailwind 3: add components with
                          `npx shadcn@4.23.1 add <name>`; never run `shadcn init` (it writes Tailwind v4 CSS).
                          Added components use shadcn token names (foreground, ring, popover,
                          muted-foreground...) that do not exist here: restyle them to DESIGN.md
                          tokens before use. `accent` here is brick, for small marks only.
scripts/check-static-routes.mjs  Fails if a public page stops being prerendered (run after a build)
scripts/check-layout-cache.mjs   Fails if rendering a page queries the database (run after a build)
scripts/public-routes.mjs        Public routes both checks cover: add each new public page here
tests/design/             Tokens and WCAG contrast checked against DESIGN.md
tests/schema/             Schema/migration checks (no database needed)
tests/seed/               Dev seed guard and wiring checks (no database needed)
tests/integration/        Tests that need a database (skipped without DATABASE_URL;
                          write tests run only against a local DB or ALLOW_DB_WRITE_TESTS=true)
.github/workflows/ci.yml  CI: validate schema, migrate, typecheck, lint, test, build, static-route and
                          layout-cache checks
```

## Requirements
- Node.js 20.19+, 22.12+ or 24 LTS (Vercel runs Node 24; use an LTS locally if possible)
- A Postgres database — a Neon branch for development is the documented setup

## Getting started
1. `cp .env.example .env` and set `DATABASE_URL` (Neon **pooled** connection string)
   and `DATABASE_URL_UNPOOLED` (Neon **direct** connection string).
2. `npm install` (also generates the Prisma client)
3. `npm run prisma:migrate` to apply migrations to your development database.
4. `npm run dev` → http://localhost:3000

### Local Postgres (Docker)
Alternative to a Neon branch for local development: a PostgreSQL 17 container on host
port 5433 (5432 is left to other projects), with its data in a named volume. The port is
bound to 127.0.0.1 only, so the database is not reachable from the network.

```bash
docker run -d --name junk-removal-postgres -p 127.0.0.1:5433:5432 \
  -e POSTGRES_USER=junk -e POSTGRES_PASSWORD=junk_local_dev \
  -e POSTGRES_DB=junk_removal -v junk-removal-pgdata:/var/lib/postgresql/data \
  postgres:17
```

- In `.env`, set both `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to
  `postgresql://junk:junk_local_dev@127.0.0.1:5433/junk_removal`, then run `npx prisma migrate deploy`.
- If the container exists but is stopped: `docker start junk-removal-postgres`.
- With this local URL, `npm test` also runs the DB integration tests (they create and clean up their own rows).

## Scripts
| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | `prisma generate` + production build. Needs `DATABASE_URL` and a reachable database every time: the root layout reads the business profile and services at build time |
| `npm run vercel-build` | Used by Vercel: generate + `prisma migrate deploy` + build |
| `npm run check:static` | After a build: fails unless `/`, `/service-areas`, `/contact`, `/services` and every `/services/<slug>` the build found are prerendered with ISR, the 404 page stays prerendered, `/services/[slug]` never renders an unknown slug on demand, and `/dev/design-system` is a 404 |
| `npm run check:layout-cache` | After a build: starts a temporary copy of the build with its cached pages removed and the database unreachable, then fails unless every public page, every prerendered service page and the 404 page render on demand from the data cache (identical to the build's HTML), POSTs are answered without errors, and an unknown service slug gets the 404 page without anything stored for its path. Never touches `.next` itself |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm test` | Vitest; DB integration tests run only when `DATABASE_URL` is set |
| `npm run prisma:migrate` | Create/apply a dev migration |
| `npm run prisma:studio` | Browse the database |
| `npm run db:seed` | Development only: upserts one fictional BusinessProfile, the six PRD service types (name, slug, one-line description, and **draft** page copy for the owner to review: long description and process steps; no pricing, photos or item lists) and eight real Greater Boston towns as **placeholder coverage** (the owner has not confirmed which towns are served), in one transaction. Needs the Docker "Local Postgres" setup above: it refuses every host except localhost/127.0.0.1 (so a Neon branch is refused on purpose), production and CI, refuses (writing nothing) a database whose BusinessProfile, Service or ServiceArea tables hold rows it did not write, and is never part of build or CI |

## Service pages
`/services/[slug]` is prerendered for every active Service row at build time, then
refreshed hourly like every public page (ISR + data cache, tag `services`):

- **Editing** an existing service, or **switching one off**, shows within the cache
  period (up to about two hours; a switched-off service's page becomes a 404 and its
  links disappear).
- **Switching a service on, or adding one, needs a redeploy.** The route uses
  `dynamicParams = false`: only the slugs prerendered by the build exist, and links
  (homepage cards, menus, footer, /services) only point at those. With
  `dynamicParams = true`, Next rendered and stored a 404 for every unknown slug
  requested (measured in Task 5: 7 files, about 50 KB, per path in
  `.next/server/route-cache`), so random URLs could fill the cache. The Phase 4 admin
  adds on-demand revalidation for this.
- An unknown slug is answered with the prebuilt 404 page: no render, no database query,
  nothing stored (`npm run check:static` and `npm run check:layout-cache` assert it).
- The build records which slugs it prerendered in the data cache (never refreshed). Clear
  `.next/cache` only together with a rebuild. On Vercel this is still to be confirmed: see
  "Deploy checks" below.

## Lead capture (quote form)
The quote form (`src/components/quote/quote-form.tsx`) is on `/contact` and, from 1024px,
in the homepage and service-page heroes (a service page preselects its service). It posts
JSON to `POST /api/leads` (`src/lib/leads/handler.ts`), which:

1. accepts only same-origin requests (`Origin` must match the host, or be absent with
   `Sec-Fetch-Site: same-origin`), `application/json`
   bodies and at most 16 KB;
2. rate-limits per client IP in Upstash: 5 requests per 10 minutes and 20 per 24 hours
   (the IP is hashed, without a secret salt, before it reaches Redis; the 24-hour window counts
   only requests the 10-minute window allows); over the limit it answers `429` with
   `Retry-After`. If Upstash is not configured, unreachable or slower than 1.5 s, the
   request goes through and an error is logged: a lost lead costs more than a missed limit;
3. answers a filled honeypot field (`qf_hp`) like a success (`201`), storing and sending nothing;
4. validates with the shared Zod schema (`src/lib/validations/lead.ts`): name, phone (10 US
   digits) and ZIP required; email, address, service and description optional; every
   field trimmed and length-limited; unknown fields rejected; utm_* values are cleaned (never
   a reason to reject the lead);
5. stores a `QuoteRequest` (status `new`). `serviceId` comes from an active service slug,
   `locationId` from the ZIP's first five digits in `ServiceArea.zipCodes` (active towns
   first); either may be null. utm_* values from the landing URL (kept for the browser tab)
   are stored, and `source` is derived from them (`src/lib/leads/store.ts`: cpc/paid → ads,
   gbp → gbp, mail/print → direct_mail, referral, organic; none → direct);
6. only then emails the owner through Resend (text + escaped HTML, Reply-To = the
   customer's email when given). A failed or unconfigured email is logged; the visitor still
   gets success because the lead is stored. A failed database write answers `503` and the
   form tells the visitor to call.

Logs hold lead ids, error names and codes only, never names, phones, emails, addresses
or descriptions. Look for `[leads]` lines: `lead NOT stored`, `owner email failed`,
`owner email not sent`, `owner email timed out`, `rate limit off` / `rate limit check failed` /
`rate limit check timed out`, `service lookup failed` / `town lookup failed`, `honeypot filled`
and `refused: not a same-origin request`.

Environment variables: `RESEND_API_KEY`, `LEAD_NOTIFICATION_EMAIL`, `LEAD_FROM_EMAIL`
(empty = `onboarding@resend.dev`, which Resend delivers only to the Resend account's own
address), `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Tests mock Upstash and
Resend; no test sends email or touches Redis.

## SEO and indexing
- **Environment:** `SITE_URL` (public origin, no path; empty = `http://localhost:3000`) feeds
  `metadataBase`, canonicals, the sitemap and the JSON-LD (`src/lib/seo.ts`).
  `SEO_ALLOW_INDEXING` must be exactly `true` to allow indexing; otherwise every page sends
  `noindex, nofollow`, `robots.txt` disallows everything and `sitemap.xml` is empty. The site
  holds placeholder business data until the owner supplies real content, and stays noindex while
  the stored profile holds demo data, whatever this variable says (see "Loading content").
- **Metadata:** one title template (`%s | Junk Fleet`), `pageMetadata()` per page (title,
  description, canonical, Open Graph, Twitter). A service page uses `Service.metaTitle` /
  `metaDescription` when set, otherwise its name and short description
  (`src/lib/service-metadata.ts`). The default Open Graph image is drawn at build time
  (`src/app/opengraph-image.tsx`) from the wordmark treatment and palette in `DESIGN.md`.
- **Generated files:** `src/app/robots.ts`, `src/app/sitemap.ts` (public pages plus the active
  service pages that exist in this deployment; `/dev` and `/api` never). Hourly ISR.
- **404:** `src/app/not-found.tsx`, prerendered, with links and the call and quote actions.
- **JSON-LD (homepage):** `LocalBusiness` from the cached BusinessProfile and active towns
  (`src/lib/local-business-jsonld.ts`). A property is omitted when its data is missing; no
  rating, review, price range, image or country (none is in the database); nothing at all
  without a profile row.

## Loading content
`content/demo.json` (fictional) and, later, `content/site.json` (the owner's real facts) are
loaded with `npm run content:apply`; `content/README.md` documents every field. It validates the
file (unknown fields rejected, every problem reported with its path), upserts the single
`BusinessProfile` and upserts services and service areas by `slug` in one transaction. It never
deletes a row and never touches `QuoteRequest` or `LeadPhoto`. Without `--apply` it is a dry run
that reads the database and prints what would be created, updated or unchanged per table. A
second run reports no changes. The connection string is read from the env file only (never from
the shell) and is never printed; it uses the dev seed's URL checks.

Options: `--file <path>` (default `content/site.json`), `--env-file <path>` (default `.env`),
`--confirm-host <host>`, `--apply`. Any host other than `localhost` or `127.0.0.1` is refused
unless `--confirm-host` equals the host in the connection string.

Local (the Docker database in `.env`):
```bash
npm run content:apply -- --file content/demo.json
npm run content:apply -- --file content/demo.json --apply
```

Production (the real file, run from your own machine). Put the production `DATABASE_URL` in
`.env.production.local` (gitignored by the `.env.*` rule; check with
`git check-ignore -v .env.production.local`). Use the **host** of that URL as `<host>`:
```bash
npm run content:apply -- --file content/site.json --env-file .env.production.local --confirm-host <host>
npm run content:apply -- --file content/site.json --env-file .env.production.local --confirm-host <host> --apply
```
Dry run first and read it; then `--apply`; then redeploy (pages read the database at build time
and refresh hourly). Re-run the "Deploy checks" below after the first load: every service link
must return 200.

While the stored profile still holds demo data (a 555-01xx phone, an example.com email or the
placeholder address), every page stays `noindex`, `robots.txt` disallows everything and the
sitemap is empty, **even with `SEO_ALLOW_INDEXING=true`**; the build logs a warning
(`[seo] ... still holds demo data`).

## Analytics (GA4)
- `NEXT_PUBLIC_GA4_MEASUREMENT_ID` (`G-XXXXXXXXXX`, read at build time). Unset or malformed: no
  script is added and the browser makes no request (`src/components/analytics.tsx`). Set: gtag.js
  loads after the page is interactive (`next/script` `afterInteractive`), with Google signals and ad
  personalisation off.
- Events (`src/lib/analytics.ts`), never with personal data:
  - `generate_lead`: after the server accepts a quote request. Parameters: `service` (slug, when
    chosen) and `page_path`. Not sent for failed submits or a filled honeypot.
  - `phone_click`: every click on a `tel:` link, one listener for the whole site
    (`src/components/phone-click-tracker.tsx`). Parameters: `location` (`header`, `hero`,
    `call_bar`, `footer`, `contact`, `closing_cta`, `not_found` or `page`) and `page_path`. A new
    area gets its own name with `data-track-location` on its container.
- In GA4, mark `generate_lead` as a key event; add `phone_click` too if calls count as conversions.

## Performance checks
There is no Lighthouse step in CI: scores move by a few hundred ms between runs on shared
runners, so a budget would fail at random. Run it by hand against a production build:

```bash
npm run build && npx next start -p 3100 &
npx lighthouse@12 http://localhost:3100/ --only-categories=performance --form-factor=mobile --quiet --output=json | jq '.audits | {lcp: .["largest-contentful-paint"].displayValue, cls: .["cumulative-layout-shift"].displayValue, tbt: .["total-blocking-time"].displayValue}'
```

Run each page (`/`, one `/services/<slug>`, `/contact`) three times and compare medians. The quote
form's validation (Zod, about 50 KB gzipped) is a separate chunk that loads when a visitor first
touches the form, so keep `zod` and `@hookform/resolvers/zod` out of static imports in
`src/components/quote/quote-form.tsx` (`src/lib/validations/lead-shared.ts` holds what the form needs
without Zod).

## Deployment (Vercel + Neon)
1. Push this repo to GitHub and import it as a Vercel project (framework: Next.js).
   Vercel runs `npm run vercel-build`, which applies pending migrations before building.
2. Add the Neon integration in Vercel (Storage → Neon). It sets `DATABASE_URL` and
   `DATABASE_URL_UNPOOLED` for production and creates a database branch per preview deployment.
3. Add the remaining environment variables from `.env.example` as each roadmap task needs them.
   Set `SITE_URL` (the public origin, e.g. `https://www.example.com`) for production; see
   "SEO and indexing" for `SEO_ALLOW_INDEXING`, which stays unset until launch.
4. Custom domain: Vercel project → Settings → Domains → add the domain and set the DNS
   records Vercel shows. SSL certificates are issued automatically.

### Deploy checks
On the first Vercel deploy (preview, then production), confirm that `buildTimeRead`
(`src/lib/cached-read.ts`) sees its build-time entry at runtime. The service links depend
on it: they point only at the slugs the build prerendered. `npm run check:layout-cache`
proves this for `next start`, not for Vercel's data cache, which may be regional.

- The Services menu, the footer's Services group, the homepage cards and `/services` list
  every active service.
- Every service link answers 200 (open each one, or `curl -sI` every `/services/<slug>`
  from the menu).
- Repeat once after the deployment has served traffic for over an hour, so the hourly
  cache has refreshed at least once.

Lead capture, on the first deploy (preview, then production):
- All five lead variables above are set for that environment; `LEAD_FROM_EMAIL` uses a domain
  verified in Resend (otherwise mail reaches only the Resend account's own address).
- Submit one clearly marked test lead through `/contact`; the row appears in `QuoteRequest`
  and the owner email arrives with Reply-To set. Delete the test row afterwards.
- The function logs show `[leads] stored lead <id>` and no `rate limit off` line.
- Six quick submissions from one connection: the sixth gets "Too many quote requests".

SEO and indexing, on every deploy (preview, then production), and again at launch:
- Before launch, `SEO_ALLOW_INDEXING` is **unset** in every environment: view-source of any
  page shows `<meta name="robots" content="noindex, nofollow">`, `/robots.txt` is
  `User-Agent: *` / `Disallow: /`, and `/sitemap.xml` is empty.
- At launch, once the owner's real business details and content are in the database, set
  `SEO_ALLOW_INDEXING=true` **for Production only** (never Preview) and redeploy: both are read
  at build time. Then each page shows `index, follow`, `/robots.txt` allows `/` except `/api/`
  and `/dev/` and names the sitemap, and `/sitemap.xml` lists the public pages and every active
  service page.
- `SITE_URL` is the production origin: the canonical link, `og:url`, the sitemap URLs and the
  JSON-LD `url` all start with it. With it unset they point at `http://localhost:3000`.
- Check the homepage JSON-LD (view-source, or Google's Rich Results Test) once the real profile
  is entered: it must list only what the owner supplied.
- After the first real content load ("Loading content"), every service link answers 200:
  `curl -s -o /dev/null -w "%{http_code} %{url_effective}\n" <SITE_URL>/services/<slug>` for each
  slug in `content/site.json`, and no page still shows a demo value. While any demo value
  remains in the database the site stays noindex even with `SEO_ALLOW_INDEXING=true`.

If a service link is missing or answers 404, the runtime did not get the build's entry and
re-read the slugs from the database. The fallback is to fix the slug list in the build
output instead of the data cache: a build step that writes the active slugs to a generated
module (`src/generated/`), read by `generateStaticParams` and by `getServicePages`. Until
that lands, redeploy after activating or adding a service.

## Current phase
**Phase 1 — Core Site & Lead Capture** (see `TODO.md` for task-level status).
Lead capture is live (task 8, see "Lead capture"); base technical SEO and the
homepage JSON-LD are in (tasks 9 and 11, see "SEO and indexing"); Core Web Vitals and
GA4 are in (tasks 10 and 12, see "Performance checks" and "Analytics (GA4)").
