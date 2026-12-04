---
# gstack: design-md-format=spec
name: Junk Fleet
description: Brick & Harbor. Commonwealth blue for every action over a quiet, drifting brick-course texture, cool granite neutrals and real crew photos, for a fast, trustworthy, local junk removal site on a phone.
colors:
  background: "#F3F5F7"        # granite
  surface: "#FFFFFF"
  surface-2: "#E9EDF1"
  text: "#1A2029"              # ink
  text-muted: "#4B5563"        # slate
  border: "#7B8794"            # curb: input borders, 3.35:1 non-text
  hairline: "#D7DDE4"
  primary: "#2356A0"           # Commonwealth blue: every action and link
  primary-hover: "#1B437E"
  on-primary: "#FFFFFF"
  primary-tint: "#E7EEF9"
  accent: "#A33B27"            # brick: small marks only
  brick-line: "#A33B27"        # background texture lines (light)
  success: "#1E6B3A"
  success-tint: "#E7F4EC"
  warning: "#8A5300"
  warning-tint: "#FFF4E0"
  error: "#B42318"
  error-tint: "#FDECEA"
  focus: "#1A2029"
  ink-chip: "#1A2029"          # solid labels on photos ("Before", "After")
  on-ink-chip: "#FFFFFF"
  dark-background: "#11161D"
  dark-surface: "#19202A"
  dark-surface-2: "#212A36"
  dark-text: "#E6EAF0"
  dark-text-muted: "#A6B0BD"
  dark-border: "#6F7B8A"
  dark-hairline: "#2A3340"
  dark-primary: "#93B4EC"
  dark-primary-hover: "#ADC6F1"
  dark-on-primary: "#0D131B"
  dark-primary-tint: "#1B2539"
  dark-accent: "#E8836B"
  dark-brick-line: "#F4A27E"   # its own lighter, warmer terracotta for dark
  dark-success: "#7FD39A"
  dark-success-tint: "#16251C"
  dark-warning: "#F2B866"
  dark-warning-tint: "#2A2215"
  dark-error: "#F08A7E"
  dark-error-tint: "#2D1A18"
  dark-focus: "#E6EAF0"
  dark-ink-chip: "#E6EAF0"
  dark-on-ink-chip: "#11161D"
typography:
  display:
    fontFamily: Bricolage Grotesque
    fontWeight: 760
    fontSize: clamp(2.1rem, 1.5rem + 3vw, 3.5rem)
    lineHeight: 1.02
    letterSpacing: -0.02em
    fontStretch: 90%
  h2:
    fontFamily: Bricolage Grotesque
    fontWeight: 720
    fontSize: clamp(1.6rem, 1.3rem + 1.4vw, 2.25rem)
    lineHeight: 1.1
    letterSpacing: -0.02em
  h3:
    fontFamily: Bricolage Grotesque
    fontWeight: 700
    fontSize: 1.25rem
    lineHeight: 1.2
    letterSpacing: -0.01em
  wordmark:
    fontFamily: Bricolage Grotesque
    fontWeight: 800
    fontStretch: 85%
    letterSpacing: -0.035em
  body:
    fontFamily: Source Sans 3
    fontWeight: 400
    fontSize: 1.0625rem
    lineHeight: 1.55
  label:
    fontFamily: Source Sans 3
    fontWeight: 650
    fontSize: 0.9375rem
    letterSpacing: 0em
  button:
    fontFamily: Source Sans 3
    fontWeight: 650
    fontSize: 1rem
  figures:
    fontFamily: Source Sans 3
    fontFeature: tnum
rounded:
  sm: 4px
  md: 6px
  lg: 10px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    minHeight: 48px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    borderColor: "{colors.primary}"
    rounded: "{rounded.md}"
    minHeight: 48px
  input:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.sm}"
    minHeight: 48px
  input-error:
    borderColor: "{colors.error}"
  panel:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.lg}"
  call-bar:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.hairline}"
  focus-ring:
    outlineColor: "{colors.focus}"
    outlineWidth: 3px
    outlineOffset: 2px
  nav-link:
    textColor: "{colors.text}"
  photo:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.lg}"
  photo-label:
    backgroundColor: "{colors.ink-chip}"
    textColor: "{colors.on-ink-chip}"
    rounded: "{rounded.sm}"
  brick-background:
    lineColor: "{colors.brick-line}"
    lineColorDark: "{colors.dark-brick-line}"
    lineWidth: 2px
    tileSize: 96px 48px
    opacity: 0.0775
    opacityDark: 0.0725
---

# Junk Fleet

## Overview

**Creative North Star:** Brick & Harbor. Commonwealth blue carries every action and the feeling of trust; a quiet brick-course texture and real crew photos say "local crew" before the visitor reads a word; the layout makes the quote and the call the fastest things on the screen.
**The one thing to remember (owner, 2026-11-28):** "Fast quote, local crew": I sent a photo and got a real price fast, from a crew that knows my street. Every decision below serves it.
**Product context:** Marketing site for Junk Fleet, a junk removal business that starts in Greater Boston (a non-geographic brand: the name carries no town). Visitors: homeowners, renters, landlords, property managers, small businesses, mostly on a phone from local search. Goal: a call or a quote request. Stack: Next.js 16 App Router, Tailwind CSS 3.4, shadcn/ui (next task), fonts via next/font.
**Mode per surface:**
- Persuade: public site (homepage, service pages, service-area page, contact, quote form).
- Operate: admin lead inbox and content tools (Phase 4), same tokens, denser spacing, no background texture.
**Reference sites:** junkaway.today (read as text only, inspiration for structure, not design); category roundups from Zarla, Stacc and Hook Agency; Boston competitors 1-800-GOT-JUNK, The Junkluggers and Junk King. The blue is deeper than the bright royal blue the largest national competitor uses, and the brick texture is unlike any of them.
**Key characteristics:**
- One action color (Commonwealth blue) for quote, call and links; brick only for small marks and the texture.
- Granite ground with white panels; a faint brick-course texture drifting under the hero.
- Real photos of the crew and real before/after jobs as the main trust signal.
- Plain-words headlines ("Junk removal across Greater Boston"), no slogans.
- Click-to-call and quote always one thumb away (sticky bar on mobile); neighborhoods named, not ZIP codes.

## Colors

**Strategy:** Full palette, restrained in use. Commonwealth blue owns every interactive element; brick appears only as small marks (the wordmark's full stop, step numbers) and as the background texture; ink and slate carry the text; granite and white separate page from panel.
**Light or dark:** Light by default. The use scene is a phone in daylight, often outdoors or in a cluttered room, one hand free. Dark tokens exist for visitors whose OS asks for dark mode and for the admin used at night; dark surfaces step up in lightness (background, surface, surface-2) to keep hierarchy instead of inverting.

Contrast (WCAG AA, checked 2026-11-28):
- Light: ink on granite 14.98:1, slate on granite 6.91:1, slate on white 7.56:1, white on blue 7.22:1, white on blue-hover 9.76:1, blue link on white 7.22:1 and on granite 6.60:1, ink on blue tint 14.03:1, brick on granite 5.98:1, success 5.97:1, warning 5.79:1, error 6.02:1 on granite, each status color on its tint 5.75:1 or better.
- Dark: text 15.04:1, muted 8.27:1 (7.47:1 on surface), dark blue on background 8.63:1, dark text on dark blue 8.86:1, accent 6.82:1, error 7.47:1, success 10.11:1, warning 10.22:1.
- Non-text: curb input border 3.35:1 on granite (3.66:1 on white); dark border 4.22:1.

Rules: brick never carries text larger than a mark and is never an error signal; error red always comes with an icon and words; status is shown with a tinted background plus label, never a colored side edge.

## Typography

Two families, both on Google Fonts and verified in next/font's own font data (Next.js 16.4.6) on 2026-11-28, both SIL Open Font License, latin and latin-ext subsets:
- **Bricolage Grotesque** (variable: opsz 12–96, wdth 75–100, wght 200–800): headlines and the wordmark. Its slightly irregular, hand-set grotesque details give the site a local, made-by-people voice without looking like a toy. Display at width 90 and optical size auto; the wordmark at width 85, weight 800.
- **Source Sans 3** (variable: wght 200–900, with italics): body, labels, buttons, forms, tables. Highly legible at small sizes on phones in glare. Numbers (phone, ZIP, times, prices) use its tabular figures (`tnum`), so no third "mono" family is loaded.

Loading: `next/font/google`, variable fonts, `display: swap`, latin subset; only the display face's needed axes. Headline sizes step clearly above body (display clamp 2.1–3.5rem, h2 1.6–2.25rem, h3 1.25rem, body 17px). Bricolage is never used for body text or form labels.

## Layout

- Phone first: one left-aligned column, 16px side padding (20px from 390px up), content max width 1160px on desktop.
- Mobile homepage order: headline, paragraph, Get a free quote, Call, hero photo (4:3), trust facts, then sections.
- Desktop homepage: headline, paragraph, calls to action and the hero photo (3:2) on the left; the quote form panel on the right, in the first screen.
- Service pages: the same hero layout, with that service preselected in the form. Below 1024px the heroes keep their quote and call buttons, which lead to the form on /contact.
- Contact page: phones show the heading, the quote form, then phone, email, address, hours and the map; from 1024px the heading and the details sit on the left and the quote form takes a fixed 24rem column on the right, spanning both.
- Rhythm: 4px base; 24–32px between related blocks, 48–64px between sections; sections differ in height according to their content.
- Sticky call bar on mobile (Call now + Free quote, both 48px tall) on every public page; always visible, not animated.
- Navigation (see "Components"): below 1024px the header is the wordmark and the phone link with one row of plain text links under them; from 1024px one row with the nav, the phone link and the quote button.
- "The crew" block: text on the left, two 4:5 portraits on the right; stacked on phones.
- Before/after: each pair shows before and after side by side (4:3 each); pairs sit two per row from tablet up, one per row on phones.
- Plain-sentence "How it works" in three steps; service areas as named towns or neighborhoods; service pages list what goes and what stays (owner-confirmed items only).

## Photography

Real photos are the main trust signal. Slots:
- **Hero:** 3:2 on desktop (left column, under the calls to action), 4:3 on mobile (under the call buttons). Likely the LCP element: `next/image` with `priority`, explicit `sizes`, AVIF/WebP, about 120 KB at phone width.
- **The crew:** portraits at 4:5; names and roles only when the owner supplies them.
- **Before/after:** 4:3 pairs; a solid ink label ("Before", "After") in the top-left corner, 8px inset; the caption (town and job type, owner-supplied) sits below.

Rules:
- Corners use `rounded.lg` (10px); photos are solid panels over any background texture.
- Text never sits on a photo. The only exception is the solid ink before/after label; captions and headings sit beside or below.
- Every photo needs alt text that describes the job or the person's role.
- Until the owner supplies real photos, each slot shows a clearly marked neutral placeholder: surface-2 fill, dashed curb border, a camera glyph and the words "Real photo from the owner". Never stock photos or AI-generated people presented as this company's crew.

## Background texture

A running-bond brick-course pattern sits behind the hero and the "Where we work" section only, never on the whole page and never in the admin.
- Uniform, edge to edge: no mask, no cleared areas. Headlines, paragraphs and buttons sit directly on it; the photo slots and the quote form are solid panels on top.
- Drawn as 2px lines in brick #A33B27 (light) or terracotta #F4A27E (dark) through an inline SVG mask (96×48 tile, no network request).
- Strength is tuned per theme to the same line-to-background contrast. **Default: subtle.**

| Strength | Light opacity | Dark opacity | Line vs background | Headline/body text on a line | Muted text on a line | Blue link on a line |
|---|---|---|---|---|---|---|
| **Subtle (default)** | 7.75% | 7.25% | 1.12:1 | 13.36 / 13.38:1 | 6.16 / 7.36:1 | 5.89 / 7.68:1 |
| Medium | 14.5% | 12.25% | 1.24:1 | 12.04 / 12.12:1 | 5.56 / 6.67:1 | 5.31 / 6.96:1 |
| Bold | 22% | 17.75% | 1.40:1 | 10.69 / 10.74:1 | 4.93 / 5.91:1 | 4.71 / 6.16:1 |

Ratios are light / dark, measured over a brick line (the worst spot for text); every text style passes WCAG AA at every level. Any change to colors or strength must be re-measured over the lines, and a failing level gets a lower opacity, never a backing panel.

## Elevation & Depth

Depth comes from the granite/white contrast first. Panels that float (quote form, call bar) take one soft offset shadow: `0 1px 2px rgba(26,32,41,.08), 0 6px 16px -6px rgba(26,32,41,.16)`; the call bar casts upward. No glows, no zero-offset halos, no frosted glass.

## Shapes

Corners: 4px for inputs, tags and photo labels; 6px for buttons; 10px for panels and photos. Nothing fully round (no pill buttons). A control nested in a panel uses the smaller radius. Borders: 1px hairline for panels and dividers, 1.5px curb for inputs, 2px blue for secondary buttons.

## Components

- **Primary button:** Commonwealth blue, white text, 48px min height, hover blue-deep; the label names the outcome ("Get my free quote", "Call 617-…"), never "Learn more".
- **Secondary button:** white with a 2px blue border and blue text; hover blue tint.
- **Ghost/link:** blue text, underlined, 3px underline offset.
- **Focus (all interactive elements):** 3px ink outline, 2px offset; dark mode uses the light text color.
- **Disabled:** surface-2 background, slate text, hairline border; never relies on opacity alone.
- **Inputs:** white, 1.5px curb border, 48px min height; focus adds the ink ring and a blue border; errors use a red border plus a red message with an icon that says how to fix it ("Enter a 5-digit ZIP, like 02139.").
- **Alerts:** tinted background + icon + bold title + plain sentence, for success, warning, error and info (info uses the blue tint).
- **Call bar (mobile):** white, hairline top border, upward shadow, two equal buttons.
- **Navigation:** nav links are ink text, semibold, 48px tall; hover and the current page (`aria-current="page"`) turn blue and underlined.
  - **Mobile navigation (below 1024px):** under the wordmark and phone link, a hairline, then one row of plain links: Services (to the /services list), Where we work, Contact. No hamburger icon, no menu to open, no JavaScript; the row wraps to a second line rather than shrinking text or targets (it fits on one line at 320px). Services is current on /services and on every service page. Call and quote stay in the sticky call bar.
  - **Desktop (from 1024px):** Services is a disclosure menu (native `<details>`, opens with Enter or Space, closes on Escape, outside press or navigation) listing every service page, then "All services" after a hairline; the list is as wide as its longest name (up to 20rem), and on /services and every service page the Services summary takes the current state. Where we work and Contact are plain links.
  - **Footer:** the same links in two labelled groups, "Services" (every service page, then All services) and "Find us" (Where we work, Contact).
  - Service links appear only while a service has a page; with none, Services is left out everywhere.
- **Photo slot:** see Photography; placeholder state is part of the component.
- **Status badges (admin):** new = blue tint, contacted = warning tint, quoted = surface-2, booked = success tint, lost = error tint.
- Every component has designed empty, loading, error and long-content states before it ships.

## Do's and Don'ts

- Do keep Commonwealth blue as the only action color, and keep a call and a quote button reachable on every screen.
- Do write headlines and buttons in plain words that say what happens next.
- Do show business facts (license, insurance, years, guarantees, prices, reviews) only from owner-supplied data; until then, follow CLAUDE.md: a clearly marked placeholder driven from the database or config, never an invented value.
- Do use real crew and job photos; until they exist, the marked placeholder.
- Do name towns and neighborhoods; use tabular figures for phones, times, ZIPs and prices.
- Don't use stock or AI-generated people as the crew, a badge row of unverified claims, or star ratings without real reviews.
- Don't use the national chains' bright royal blue, eco green or red, or a truck cartoon.
- Don't use brick for text, errors or large filled areas, and don't put blue text on brick.
- Don't add a kicker label above headings, an icon tile above every heading, a three-column icon grid, nested cards, pill buttons, gradients or glows.
- Don't center long text; headings and body stay left-aligned.

## Motion

- **Approach:** intentional but quiet: one drifting texture, a scroll reveal, and functional state transitions.
- **Easing:** enter(ease-out) exit(ease-out) move(ease-in-out); the texture drift is linear.
- **Duration:** micro(50-100ms) short(150-250ms) medium(250-400ms) long(400-700ms)
- **The one authored moment:** the brick texture in the hero and "Where we work" drifts sideways by exactly one tile (96px) every 40s (`transform: translate3d`, linear, infinite, seamless).
- **Scroll reveal:** sections below the hero fade in and rise 16px as they enter (`opacity` + `transform`), using CSS scroll-driven animation (`animation-timeline: view()`, range entry 0–35%) inside `@supports`; browsers without support show the content with no animation. Never applied to the hero.
- **Limits:** CSS only (no video, canvas, WebGL or animation library); only `transform` and `opacity` animate; nothing animates layout; nothing animates on or delays the LCP element (hero headline or hero photo); the texture needs no network request; everything stops under `prefers-reduced-motion: reduce` (the texture stays, still). LCP target: under 2.5s on mobile.

## Alternative directions (not chosen, 2026-11-28)

Kept for reference; not part of the system.

**Brick & Patina (first pick, superseded by this revision).** The same system with patina green #1E5E55 for actions (hover #174A43, tint #E3ECE9), greener neutrals (granite #F2F4F2, ink #1C2321, slate #4D5753) and no photos or background motion. Revised on owner feedback: blue for trust, room for real photos, and a texture so the page does not feel flat.

**Dispatch (speed-first).** Truck-door lettering and a dispatch board: blunt, fast, legible in sunlight. Palette: asphalt #16181A, white #FFFFFF, concrete #F2F2EE, hi-vis yellow #FFD33D (surfaces only: ink on yellow 12.4:1; yellow on white fails), muted #50555A, success #1E7A3C, warning #8A5300, error #B3261E. Type: Archivo (display at wdth 125, 800–900) + Public Sans (body/UI). Shape: 4px base, tight, 2px corners, 2px ink borders, no shadows. Wordmark: name in Archivo Expanded Black capitals on a yellow bar.

**Moving-Day Tape (independent Claude subagent proposal).** A unit mid-turnover: primer walls, painter's tape, marker. Palette: primer #F3F4F1, ink #17181A, tape #4AA8E8 (strip surfaces only, never text; 2px ink edge), tape-edge #1F5F99 (links), marker red #C62828 (errors with icon and text). Type: Shantell Sans (wordmark, tape labels) + Atkinson Hyperlegible Next. Shape: square corners, no cards, torn tape strips. Departures: photo-first quote, GOES/STAYS sorting lists, neighborhoods as labels. Adopted here: GOES/STAYS lists and named neighborhoods; the photo-first quote button once Phase 3 photo upload exists.

Blue options compared for this revision (all AA): Harbor navy #1F4E79 (white 8.66:1), **Commonwealth blue #2356A0 (chosen, 7.22:1)**, Slate blue #36597B (7.31:1). All palettes were checked against WCAG AA, and all faces were verified in next/font's Google font data.

## Brand

**Name:** Junk Fleet (no town in the name: the business starts in Greater Boston and may grow beyond it). The name is written once in code, `BRAND_NAME` in `src/lib/site.ts`; the header and footer read the name from the BusinessProfile and fall back to it. The domain is configured through `SITE_URL`, never written in code.

**Wordmark:** `junk fleet.` Lowercase, Bricolage Grotesque 800 at width 85, letter-spacing −0.035em, Commonwealth blue (dark: `#93B4EC`), ending in a brick full stop (dark: `#E8836B`). Text on the page; in files it is outlined paths from the font (OFL), so the logo never depends on a loaded font.

**Mark:** `jf.`, chosen 2026-12-04 from three options and six variants. The letters `jf` in the wordmark's face and weight, set on a rounded square (14/64 radius) in Commonwealth blue with white letters, followed by a round full stop. The stop is terracotta orange `#F4A27E` on the blue tile (brick red has no contrast on blue) and brick `#A33B27` on the dark tile (`#93B4EC`, letters `#0D131B`). It is the favicon, app icon, social avatar and truck-door mark, and sits beside the wordmark in the header.

**Files** (`public/brand/`, outlined SVG paths, light and dark of each): `wordmark-*.svg`, `mark-*.svg`, `lockup-*.svg` (mark, then wordmark, centred on the x-height). The favicon (`src/app/icon.svg`, follows the OS colour scheme, plus `favicon.ico` for older browsers), `src/app/apple-icon.png` (180 px, full-bleed light tile) and the Open Graph and Twitter image (`src/app/opengraph-image.tsx`, which draws `lockup-light.svg`) come from the same art. Outlines were taken from the Bricolage Grotesque variable font at wght 800, wdth 85, opsz 32.

**Clear space:** the height of the mark's full stop (about 1/8 of the mark's height) on every side of the mark, and the same around the wordmark and lockup. In the header the mark is 32 px with an 8 px gap to the wordmark.

**Minimum sizes:** mark 16 px (favicon); wordmark 80 px wide; lockup 120 px wide. Below that, use the mark alone.

**One-colour use** (truck door, stamp, fax): the mark and wordmark in a single colour with the full stops in that same colour, white on Commonwealth blue or ink on white.

**Do not:** set the name in another typeface or with the full stop in blue; stretch, outline, rotate, shadow or put a gradient on the mark; put brick red on the blue tile (use the orange stop); place the wordmark on photos or on the brick texture's lines without a solid panel; add a town to the name; draw a truck or other clip-art beside it.

**Earlier name candidates** (before 2026-12-04; Junk Fleet was chosen by the owner): Hub Haul, Commonwealth Hauling Co., Wicked Clear, Three-Decker Hauling, Clean Curb Co.

## Owner inputs still needed

Phone, email, address and hours (the dev seed holds fictional placeholders); real crew and job photos; license and insurance details; services offered and items accepted or refused; price ranges; reviews. Until the owner supplies them, pages use clearly marked placeholders driven from the database or config (see CLAUDE.md), never invented values.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-11-28 | Initial design system created: Brick & Patina | Created by /design-consultation from PRD.md, the owner's "fast quote, local crew" answer, category research and one independent proposal; chosen over Dispatch and Moving-Day Tape |
| 2026-11-28 | Two font families: Bricolage Grotesque + Source Sans 3, no mono | Core Web Vitals budget (LCP < 2.5s); tabular figures cover numbers |
| 2026-11-28 | GOES/STAYS lists and named neighborhoods adopted from the independent proposal | Shows local knowledge with owner-supplied facts instead of badges |
| 2026-11-28 | Revised to Brick & Harbor: Commonwealth blue #2356A0 replaces patina; brick kept as accent; neutrals cooled | Owner wants a blue that signals trust; chosen from Harbor navy, Commonwealth and Slate; brick kept warm against blue (copper rejected: too close to warning amber) |
| 2026-11-28 | Photo slots added (hero 3:2 / 4:3, crew 4:5, before/after 4:3) | Real crew and job photos are the main trust signal; marked placeholders until supplied |
| 2026-11-28 | Uniform brick-course background in the hero and "Where we work", subtle by default, CSS transform drift + CSS scroll reveal | Owner asked for a page that does not feel flat, edge to edge with text on top, readable in both themes, within LCP limits |
| 2026-12-01 | Mobile navigation: one row of plain links (Services, Where we work, Contact) under the header below 1024px; desktop Services menu ends with All services; footer links in two labelled groups | Six service pages made footer-only navigation too slow for phone visitors landing deep from search; plain links need no JavaScript and keep 48px targets, costing one 48px row (owner-approved in Task 5) |
| 2026-12-04 | Brand: name Junk Fleet (non-geographic), wordmark `junk fleet.`, companion mark `jf.` (blue tile, white letters, orange full stop on the tile) with outlined SVG assets in `public/brand/` | Owner chose the name and picked option A (jf. monogram) from three options and six variants; brick red cannot be seen on the blue tile, so the tile's stop uses the terracotta already in the palette |
