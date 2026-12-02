import type { BusinessSchemaFacts, Town } from '@/lib/site';

// LocalBusiness JSON-LD for the homepage, built on the server from the cached
// BusinessProfile and the active towns. Pure: no database imports.
//
// Only values the database holds. Every property is omitted when its data is
// missing, and there is never a rating, review, price range, logo, image,
// geo position or country: none of those is in the database. No profile row,
// no JSON-LD at all.

const DAY_NAMES = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
} as const;

export type LocalBusinessJsonLd = {
  '@context': 'https://schema.org';
  '@type': 'LocalBusiness';
  name?: string;
  url: string;
  telephone?: string;
  email?: string;
  address?: {
    '@type': 'PostalAddress';
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
  };
  openingHoursSpecification?: {
    '@type': 'OpeningHoursSpecification';
    dayOfWeek: (typeof DAY_NAMES)[keyof typeof DAY_NAMES][];
    opens: string;
    closes: string;
  }[];
  areaServed?: { '@type': 'City'; name: string }[];
};

/** The JSON-LD object, or null when there is no BusinessProfile row (facts is null). */
export function buildLocalBusinessJsonLd(
  facts: BusinessSchemaFacts | null,
  towns: readonly Pick<Town, 'name'>[],
  siteUrl: string,
): LocalBusinessJsonLd | null {
  if (!facts) return null;
  const data: LocalBusinessJsonLd = { '@context': 'https://schema.org', '@type': 'LocalBusiness', url: siteUrl };
  if (facts.name) data.name = facts.name;
  if (facts.telephone) data.telephone = facts.telephone;
  if (facts.email) data.email = facts.email;
  if (facts.address) {
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: facts.address.street,
      addressLocality: facts.address.city,
      addressRegion: facts.address.state,
      postalCode: facts.address.zip,
    };
  }
  if (facts.hours?.length) {
    data.openingHoursSpecification = facts.hours.map((run) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: run.days.map((day) => DAY_NAMES[day]),
      opens: run.opens,
      closes: run.closes,
    }));
  }
  if (towns.length > 0) data.areaServed = towns.map((town) => ({ '@type': 'City', name: town.name }));
  return data;
}

/**
 * JSON for a <script type="application/ld+json"> element. Database text can
 * hold "</script>", "<!--" or line separators; escaping "<", ">", "&" and the
 * two JS line terminators as \uXXXX keeps the JSON identical once parsed and
 * makes it impossible to close the element or open an HTML comment.
 */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
