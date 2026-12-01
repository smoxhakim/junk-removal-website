// Site-wide constants and view types shared by the chrome (header, footer, call
// bar), the page sections and the server loaders. Keep this module free of
// database imports: client components may import it, and the Prisma client must
// never reach the browser (src/components/site/imports.test.ts loads the chrome
// and the homepage sections without a database).

/** Shown in the wordmark until the owner supplies a business name. */
export const BUSINESS_NAME_PLACEHOLDER = 'Business name (placeholder)';

export type HoursGroup = { days: string; hours: string };

/** What the chrome shows from the BusinessProfile row; each unusable field is null. */
export type BusinessContact = {
  name: string | null;
  phone: { display: string; href: string | null } | null;
  email: string | null;
  address: { street: string; locality: string } | null;
  hours: HoursGroup[] | null;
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

/** An active town (ServiceArea row) as the homepage lists it. */
export type Town = { slug: string; name: string };

/** Contact page; Task 7 adds the quote form to it. */
export const QUOTE_HREF = '/contact';

/** Site navigation. Every href here must be a route that exists. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/service-areas', label: 'Where we work' },
  { href: '/contact', label: 'Contact' },
];

/**
 * Service pages (/services/[slug]) are a stub that always 404s until Task 5.
 * While false, the Services menu is never shown, so an active Service row
 * (isActive defaults to true) cannot put dead links in the navigation.
 * Task 5 sets this to true when the pages ship.
 */
export const SERVICE_PAGES_LIVE = false;
