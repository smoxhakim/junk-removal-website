// Site-wide constants and view types shared by the chrome (header, footer, call
// bar), the page sections and the server loaders. Keep this module free of
// database imports: client components may import it, and the Prisma client must
// never reach the browser (src/components/site/imports.test.ts loads the chrome
// and the homepage sections without a database).

/**
 * The brand name: the wordmark's fallback when the BusinessProfile has no
 * name, the site name in page titles and Open Graph. The one place it is
 * written; a non-geographic brand, so it carries no town.
 */
export const BRAND_NAME = 'Junk Fleet';

export type HoursGroup = { days: string; hours: string };

/** What the chrome shows from the BusinessProfile row; each unusable field is null. */
export type BusinessContact = {
  name: string | null;
  phone: { display: string; href: string | null } | null;
  email: string | null;
  address: { street: string; locality: string } | null;
  hours: HoursGroup[] | null;
};

/** One run of days sharing the same opening hours, as machine-readable "HH:MM" times (for JSON-LD). */
export type OpeningHoursSpec = { days: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[]; opens: string; closes: string };

/**
 * What the BusinessProfile row gives the LocalBusiness JSON-LD; each field the
 * row cannot supply is null. The address is whole or null (street, city, state
 * and ZIP all present).
 */
export type BusinessSchemaFacts = {
  name: string | null;
  telephone: string | null;
  email: string | null;
  address: { street: string; city: string; state: string; zip: string } | null;
  hours: OpeningHoursSpec[] | null;
};

export type NavItem = { href: string; label: string };

/** Homepage trust facts from the BusinessProfile row; each missing fact is null/empty. */
export type TrustFacts = {
  license: string | null;
  insurance: string | null;
  yearsInBusiness: number | null;
  guarantees: readonly string[];
  paymentMethods: readonly string[];
};

export const NO_TRUST_FACTS: Readonly<TrustFacts> = Object.freeze({
  license: null,
  insurance: null,
  yearsInBusiness: null,
  guarantees: Object.freeze([]),
  paymentMethods: Object.freeze([]),
});

/** An active service as the homepage lists it. */
export type ServiceSummary = { slug: string; name: string; description: string | null };

/** One step of a service's process (Service.processSteps). */
export type ProcessStep = { title: string; body: string };

/**
 * An active service as its page (/services/[slug]) shows it. Each field the
 * owner has not filled in is null (or an empty list) and the page shows a
 * marked placeholder in its place.
 */
export type ServicePage = {
  slug: string;
  name: string;
  shortDescription: string | null;
  /** Markdown, rendered by src/components/markdown.tsx (never as HTML). */
  longDescription: string | null;
  processSteps: ProcessStep[];
  /** Markdown, like longDescription. */
  pricingGuidance: string | null;
  /** An https URL on an allowed image host (next.config.js images.remotePatterns). */
  heroImage: string | null;
  /** Owner-written SEO overrides (Service.metaTitle / metaDescription); null when blank. */
  metaTitle: string | null;
  metaDescription: string | null;
};

/** An active town (ServiceArea row) as the homepage lists it. */
export type Town = { slug: string; name: string };

/** An active town as /service-areas lists it: with its state (null when the row's is blank) and county. */
export type AreaTown = { slug: string; name: string; state: string | null; county: string | null };

/** The /service-areas towns of one county; `county` is null for towns without one. */
export type CountyGroup = { county: string | null; towns: AreaTown[] };

/** Contact page, where the quote form is on every screen size. */
export const QUOTE_HREF = '/contact';

/** Every active service, the parent of /services/[slug]. */
export const SERVICES_INDEX_HREF = '/services';

/** Site navigation. Every href here must be a route that exists. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/service-areas', label: 'Where we work' },
  { href: '/contact', label: 'Contact' },
];

/**
 * Whether the site's navigation points at the service pages (/services,
 * /services/[slug]), which exist since Task 5.
 * - true: the header's Services menu and mobile link row and the footer's
 *   Services group appear (getActiveServices), and the service cards on the
 *   homepage and under "Other services" link to their pages, with a link to
 *   /services below the homepage cards.
 * - false: those menus and the footer group are hidden and those cards are
 *   plain text without the /services link.
 * It does not unpublish anything: the pages stay reachable by URL, and /services
 * still links its own cards. It is a navigation switch, not a way to hide pages.
 */
export const SERVICE_PAGES_LIVE = true;
