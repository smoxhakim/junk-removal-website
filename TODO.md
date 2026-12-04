# TODO — Phased build checklist

See ARCHITECTURE.md for full detail per item. Check off as implemented.

## Phase 1 — Core Site & Lead Capture
- [ ] Repo scaffold + Vercel + custom domain/SSL
  - [x] Local scaffold: Next.js 16 + TS + Tailwind 3.4 + Prisma 7 (pg adapter), ESLint, Vitest, CI workflow — typecheck/lint/tests/build verified against Postgres 17 (2026-11-23)
  - [ ] Neon project connected (needs owner's Neon account — connection strings in `.env` / Vercel)
  - [ ] Vercel project wired (needs GitHub repo + Vercel account; Neon integration)
  - [ ] Custom domain + SSL (domain not chosen yet)
- [x] Core schema v1 (BusinessProfile, Service, ServiceArea, QuoteRequest, LeadPhoto)
  - Migration `20261123201047_core_schema_v1` — applied to Postgres 17, catalog + 19 tests verified (2026-11-23)
- [x] Design system: layout, header/footer, sticky mobile call bar, base components
  - DESIGN.md tokens/fonts, shadcn/ui on Tailwind 3, BusinessProfile-driven chrome with placeholder fallback, `/dev/design-system` (404 in production), static-route CI check — typecheck/lint/226 tests (0 skipped)/build/check:static, /qa-only and /review verified (2026-11-30)
  - Service links went live in Task 5 (`SERVICE_PAGES_LIVE` in `src/lib/site.ts`)
- [x] Homepage (hero, services overview, service-area summary, trust signals, CTA)
  - Sections from cached BusinessProfile/Service/ServiceArea reads (data cache, hourly, tagged), marked placeholders for owner facts and photos, quote panel ready for Task 8, `check:layout-cache` in CI, dev seed with services + placeholder towns — typecheck/lint/297 tests (0 skipped)/build/check:static/check:layout-cache, /qa-only (320/390/1280, light/dark, seeded/empty) and /review verified (2026-12-01)
- [x] Service pages (4–6, process steps, pricing guidance, CTA)
  - `/services/[slug]` per active Service (static, hourly ISR, `dynamicParams = false`: unknown slugs are the prebuilt 404 with nothing stored per path, measured; a newly activated service needs a redeploy until Phase 4) and a `/services` index; one cached service read for pages, menus and homepage cards; in-repo Markdown renderer (escaped elements only); marked placeholders for pricing, what goes / what stays (`src/lib/service-content.ts`) and photos; phone nav row and footer groups (DESIGN.md "Navigation"); draft seed copy for owner review; check:static and check:layout-cache cover every service page — typecheck/lint/427 tests (0 skipped)/build/check:static/check:layout-cache, /qa-only (320/390/1280, light/dark, unknown slug, empty tables; 2 findings fixed) verified (2026-12-01); /review skipped by the owner
  - First Vercel deploy: README "Deploy checks" (confirm the build-time slug list is seen at runtime)
- [x] Static service-areas page
  - `/service-areas` ("Where we work"): active ServiceArea rows (town, state) grouped by county, towns as plain text (town pages are Phase 2), on the brick texture, a line for visitors outside the list (phone wording only with a dialable number), closing CTA band, marked placeholder without towns; one cached read (`getServiceAreaGroups`, tag `service-areas`), static with hourly ISR, covered by check:static and check:layout-cache — typecheck/lint/469 tests (0 skipped)/build/check:static/check:layout-cache, /qa-only (390/1280 light, 1280 dark; no findings) verified (2026-12-01)
- [x] Contact page (map embed, hours, quote form)
  - `/contact`: phone (tel:), email (mailto:), address and hours from the cached BusinessProfile, each block omitted when missing (one marked placeholder when all are); map loads nothing until "Show map" is clicked (Google Maps embed, one small client component) plus an "Open in Maps" link, only with an address; the quote panel sits in the form's place (right 24rem column from 1024px, under the heading on phones). **The quote form itself arrives with the next task (Task 8: quote request form + /api/leads); the page holds a marked placeholder until then.** Same verification as above, /qa-only (390/1280 light, 390 dark, Show map click; no findings) (2026-12-01)
- [x] Quote request form + /api/leads (validation, honeypot, rate limit, email)
  - `POST /api/leads`: JSON only, same-origin, 16 KB cap; Upstash per IP (5 / 10 min, 20 / 24 h; fails open and logs); honeypot answered like a success; shared strict Zod schema (utm_* cleaned, never a reason to reject); `QuoteRequest` stored (status new, service from an active slug, town by ZIP, source from utm); owner email through Resend only after the row exists (text + escaped HTML, Reply-To, 8 s cap; failure logged, lead kept); `503` "call us" when the write fails; logs without personal data. Form (React Hook Form + the same schema) on /contact and in the homepage and service-page heroes from 1024px (service preselected); placeholders removed; README "Lead capture" (env names, first-deploy checks) — typecheck/lint/tests (0 skipped)/build/check:static/check:layout-cache, real end-to-end lead on localhost (row stored, then deleted), /qa-only (390/1280 light, 390 dark: empty, invalid ZIP, valid, forced failure; no findings) and /review (one pass, fixes applied) verified (2026-12-01)
  - Open from /review: zod/mini to shrink the form bundle (~55 KB gz), CAPTCHA/Turnstile (Phase 3), honeypot field name vs autofill, IPv6 /64 rate-limit buckets, duplicate-lead idempotency key
- [x] Base technical SEO (meta/OG/sitemap/robots/canonical, a11y pass)
  - `SITE_URL` (metadataBase, canonicals, sitemap, JSON-LD) and `SEO_ALLOW_INDEXING` (must be `true` for index/follow; otherwise every page sends noindex, robots.txt disallows all, sitemap empty); `pageMetadata()` per page with one title template, canonical, Open Graph and Twitter; service pages use metaTitle/metaDescription when set; generated OG/Twitter image from the wordmark and palette; `robots.ts`, `sitemap.ts`; real 404 page; honeypot renamed `qf_hp` (autofill-safe); README "SEO and indexing" + deploy checks (2026-12-01)
- [x] Core Web Vitals pass (next/image, fonts, lazy loading, LCP < 2.5s)
  - Measured (Lighthouse mobile, production build) before and after: the quote form's Zod validation now loads in its own chunk on first touch of the form (JS 202 → 175 KB gzipped per page, TBT 26–46 → 20–29 ms, no long task from our own code, CLS 0). **LCP is 3.0 s in Lighthouse's simulated slow-4G run (was 3.2 s), not under 2.5 s**: the two web fonts account for about 1 s of it and framework JS about 0.75 s. Getting under 2.5 s needs a design decision on the heading font (README "Performance checks"). Lighthouse is run by hand, not in CI (2026-12-02)
  - **Open (decision deferred):** lab LCP is 3.0 s against the 2.5 s target, and the fonts account for about 1 s of it. Fonts stay as they are; the `opsz` axis is not dropped. Revisit once the site is measured on the real Vercel deployment with PageSpeed Insights and with the real hero photo in place.
- [x] LocalBusiness JSON-LD on homepage
  - Built on the server from the cached BusinessProfile and active towns; every property omitted when missing, nothing at all without a profile row; safely serialised (2026-12-01)
- [x] GA4 + conversion events
  - `NEXT_PUBLIC_GA4_MEASUREMENT_ID`: no ID, no script, no request; otherwise gtag.js after interactive. `generate_lead` (service slug + page path) after a server-accepted quote, never for failures or the honeypot; `phone_click` (location + page path) on every `tel:` link. No personal data in any parameter (2026-12-02)
- [x] Brand and content loading (Junk Fleet)
  - Name "Junk Fleet" (`BRAND_NAME`, `src/lib/site.ts`), wordmark `junk fleet.`, `jf.` mark with outlined SVGs in `public/brand/`, favicon/apple icon/OG lockup, DESIGN.md "Brand"; `npm run content:apply` (dry run by default, `--apply`, `--confirm-host` for remote hosts, no deletes, leads untouched) with `content/demo.json` and `content/README.md`; a stored demo profile (555-01xx phone, example.com email, placeholder address) keeps every page noindex even with `SEO_ALLOW_INDEXING=true`. Open: the owner's real facts for `content/site.json`; the real domain via `SITE_URL` (2026-12-04)

## Phase 2 — Local SEO Scale
- [ ] Extend schema: isIndexable, LocationServicePage
- [ ] Dynamic location landing page template
- [ ] Location × service combo page template
- [ ] Internal linking + breadcrumb UI/schema
- [ ] Per-location LocalBusiness/Service schema
- [ ] Dynamic sitemap from DB
- [ ] Google Business Profile embed
- [ ] Content governance rules for unique local copy

## Phase 3 — Conversion & Trust
- [ ] Photo upload (presign + R2 + compression)
- [ ] Instant ballpark estimator (PricingRule + /api/estimate)
- [ ] Review schema + display + JSON-LD
- [ ] Before/after gallery with filter
- [ ] Trust bar component
- [ ] FAQ sections + FAQPage schema
- [ ] Exit-intent/scroll secondary CTA
- [ ] Multi-step quote form with autosave

## Phase 4 — Admin Dashboard & Lead Management
- [ ] Auth.js setup + AdminUser + protected /admin layout
- [ ] Lead inbox UI + filters
- [ ] Lead detail view + status history
- [ ] SMS + email new-lead notifications
- [ ] Location CMS (add/edit/activate towns + combo pages)
- [ ] Review CMS
- [ ] Photo library manager
- [ ] Blog CMS
- [ ] AuditLog write + viewer

## Phase 5 — GEO & Content Engine
- [ ] Direct-answer-first content restructuring pass
- [ ] Expanded structured data (Service/Offer/AggregateRating/Organization)
- [ ] llms.txt + AI-crawler robots directives
- [ ] Blog content plan + CMS support for cost/comparison/how-to posts
- [ ] Comparison/alternatives page template
- [ ] In-admin content scoring checklist
- [ ] lastReviewedAt + quarterly refresh workflow

## Phase 6 — Growth, Tracking & Expansion Infrastructure
- [ ] CallTrackingNumber + dynamic number insertion
- [ ] Server-side conversion pipeline (ConversionEvent + Ads/Meta APIs)
- [ ] A/B testing (Experiment/ExperimentAssignment + edge middleware)
- [ ] CRM/webhook integration (WebhookLog)
- [ ] Automated review-request flow (ReviewRequest + cron)
- [ ] New-market wizard (/api/admin/locations/scaffold)
- [ ] Monitoring/alerting (uptime, CWV, broken-link crons)
- [ ] Admin performance dashboard
