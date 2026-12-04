# Content files

`npm run content:apply` loads a content file into the database (see "Loading content" in the
project README for the commands).

- `demo.json` is **fictional**: the dev seed's business ("Junk Fleet" with a 555-01xx phone,
  an example.com email and a placeholder address), its six services with draft copy and
  placeholder towns. It has `"demo": true`. While the database holds any of those demo values
  every page stays `noindex` and `robots.txt` disallows everything, even with
  `SEO_ALLOW_INDEXING=true`.
- `site.json` is the **real** file, written from what the owner supplies. It is not in the
  repo yet. Use the same shape as `demo.json` and leave out `"demo"` (or set it to `false`).
  The loader refuses a `site.json` that still carries a demo phone, email or address.

The file is validated before anything is written. Unknown fields are rejected (a typo is an
error, not ignored), and each problem is reported with its path, such as
`services[2].slug: must be lowercase words joined by hyphens`.

## How the loader treats the file

- One `BusinessProfile` (the database must hold at most one), plus services and service areas
  matched **by `slug`**: created when missing, updated when different, left alone when equal.
- A field you **leave out** keeps its stored value (and is empty on a new row). A field set to
  `null` clears it.
- It **never deletes**. A service or town removed from the file stays in the database; set
  `"isActive": false` to take it off the site.
- It never reads or writes quote requests or their photos.

## Fields

Top level: `demo` (optional boolean), `businessProfile` (object), `services` (array, at least
one), `serviceAreas` (array, at least one).

### `businessProfile` (all from the owner)

| Field | Required | Notes |
|---|---|---|
| `name` | yes | The business name shown in the header, footer and structured data. Owner decides. |
| `phone` | yes | The real number, as customers dial it ("617-555-0142" style, up to 32 characters). Owner. |
| `email` | yes | The address that receives enquiries. Owner. |
| `address` | yes | Street line. Owner. |
| `city`, `state`, `zip` | yes | State is two capital letters (`MA`); ZIP is `02108` or `02108-1234`. |
| `hours` | yes | `{ "mon": { "open": "08:00", "close": "18:00" }, ... }`, 24-hour `HH:MM`, days `mon`..`sun`. A day left out means closed. Owner. |
| `licenseNumber` | no | Only if the owner has one. Never guessed. |
| `insuranceInfo` | no | Only what the owner can state. |
| `yearsInBusiness` | no | Whole number. Owner. |
| `guarantees` | no | List of short sentences the owner stands behind. |
| `paymentMethodsAccepted` | no | List, for example `["Cash", "Credit card"]`. |
| `googleBusinessProfileId` | no | When the owner has a Google Business Profile. |

### `services[]`

| Field | Required | Notes |
|---|---|---|
| `slug` | yes | URL part (`/services/<slug>`): lowercase words joined by hyphens, unique, up to 100 characters. Changing it changes the page's URL. |
| `name` | yes | Shown in menus and headings. |
| `shortDescription` | yes | One sentence for cards and the meta description. |
| `longDescription` | yes | Markdown; paragraphs separated by a blank line. |
| `processSteps` | yes | At least one `{ "title": "...", "body": "..." }`, in order. |
| `pricingGuidance` | no | Markdown. **Owner only**: never an estimate invented for them. |
| `heroImage` | no | `https` URL of a real photo of the owner's work. |
| `isActive` | no | `false` removes it from the site (default `true` on a new row). |
| `metaTitle`, `metaDescription` | no | Owner-written search result text. |

The demo copy in `demo.json` is a draft written by the developer. The owner must rewrite or
approve every sentence, and say what each service takes and refuses, before launch.

### `serviceAreas[]`

| Field | Required | Notes |
|---|---|---|
| `slug` | yes | Lowercase hyphenated, unique. |
| `name` | yes | Town or neighbourhood. |
| `state` | yes | Two capital letters. |
| `county` | no | Groups towns on the service-areas page. |
| `zipCodes` | no | 5-digit strings; a quote request's ZIP is matched against them. |
| `lat`, `lng` | no | Numbers. |
| `introContent` | no | Unique copy for the town. |
| `isActive` | no | Only active towns are listed (default `true` on a new row). |
| `metaTitle`, `metaDescription` | no | Owner-written. |

The towns in `demo.json` are real names but **not** the owner's real coverage.

## Facts that must come from the owner

Business name, phone, email, street address, hours, licence and insurance details, years in
business, guarantees and payment methods, the towns actually served (and their ZIP codes), what
each service takes and refuses, any price guidance, and real photos. Do not fill any of these
in from the demo file, from memory or from a competitor.
