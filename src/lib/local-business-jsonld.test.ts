import { describe, expect, it, vi } from 'vitest';
import { buildLocalBusinessJsonLd, serializeJsonLd, type LocalBusinessJsonLd } from './local-business-jsonld';
import type { BusinessSchemaFacts } from './site';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));
const { toSchemaFacts } = await import('./business-profile');

// Fictional values only (555-01xx and example.com are reserved for examples).
const SITE = 'https://www.example.com';
const full: BusinessSchemaFacts = {
  name: 'Fixture Hauling',
  telephone: '617-555-0199',
  email: 'hello@example.com',
  address: { street: '1 Fixture Way', city: 'Fixtureville', state: 'MA', zip: '02100' },
  hours: [
    { days: ['mon', 'tue', 'wed', 'thu', 'fri'], opens: '08:00', closes: '18:00' },
    { days: ['sat'], opens: '09:00', closes: '14:00' },
  ],
};
const towns = [{ name: 'Fixtureville' }, { name: 'Sampleton' }];

// What schema.org defines for LocalBusiness and the types nested in it (the
// properties this module may emit), and the DayOfWeek values.
const ALLOWED = {
  LocalBusiness: ['@context', '@type', 'name', 'url', 'telephone', 'email', 'address', 'openingHoursSpecification', 'areaServed'],
  PostalAddress: ['@type', 'streetAddress', 'addressLocality', 'addressRegion', 'postalCode'],
  OpeningHoursSpecification: ['@type', 'dayOfWeek', 'opens', 'closes'],
  City: ['@type', 'name'],
};
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Round-trips through the serialised form and checks it is JSON-LD for a LocalBusiness. */
function assertValidLocalBusiness(data: LocalBusinessJsonLd) {
  const parsed = JSON.parse(serializeJsonLd(data));
  expect(parsed).toEqual(data);
  expect(parsed['@context']).toBe('https://schema.org');
  expect(parsed['@type']).toBe('LocalBusiness');
  const check = (node: Record<string, unknown>, type: keyof typeof ALLOWED) => {
    expect(node['@type']).toBe(type);
    for (const key of Object.keys(node)) expect(ALLOWED[type]).toContain(key);
  };
  check(parsed, 'LocalBusiness');
  expect(() => new URL(parsed.url)).not.toThrow();
  if (parsed.address) check(parsed.address, 'PostalAddress');
  for (const spec of parsed.openingHoursSpecification ?? []) {
    check(spec, 'OpeningHoursSpecification');
    for (const day of spec.dayOfWeek) expect(DAYS).toContain(day);
    expect(spec.opens).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    expect(spec.closes).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
  }
  for (const area of parsed.areaServed ?? []) check(area, 'City');
}

describe('buildLocalBusinessJsonLd', () => {
  it('has every property for a full profile', () => {
    const data = buildLocalBusinessJsonLd(full, towns, SITE);
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Fixture Hauling',
      url: SITE,
      telephone: '617-555-0199',
      email: 'hello@example.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '1 Fixture Way',
        addressLocality: 'Fixtureville',
        addressRegion: 'MA',
        postalCode: '02100',
      },
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' },
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '09:00', closes: '14:00' },
      ],
      areaServed: [
        { '@type': 'City', name: 'Fixtureville' },
        { '@type': 'City', name: 'Sampleton' },
      ],
    });
    assertValidLocalBusiness(data!);
  });

  it('omits each property whose data is missing (partial profile)', () => {
    const data = buildLocalBusinessJsonLd({ name: 'Fixture Hauling', telephone: null, email: null, address: null, hours: null }, [], SITE);
    expect(data).toEqual({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Fixture Hauling', url: SITE });
    assertValidLocalBusiness(data!);
    const noName = buildLocalBusinessJsonLd({ ...full, name: null }, towns, SITE)!;
    expect('name' in noName).toBe(false);
    assertValidLocalBusiness(noName);
  });

  it('is null (no JSON-LD at all) when there is no profile row', () => {
    expect(buildLocalBusinessJsonLd(null, towns, SITE)).toBeNull();
  });

  it('never carries a rating, review, price range or any other value not in the database', () => {
    const text = JSON.stringify(buildLocalBusinessJsonLd(full, towns, SITE));
    for (const forbidden of ['aggregateRating', 'review', 'priceRange', 'image', 'logo', 'geo', 'addressCountry', 'sameAs']) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe('toSchemaFacts', () => {
  const row = {
    name: ' Fixture Hauling ',
    phone: '617-555-0199',
    email: 'hello@example.com',
    address: '1 Fixture Way',
    city: 'Fixtureville',
    state: 'MA',
    zip: '02100',
    hours: { mon: { open: '08:00', close: '18:00' }, tue: { open: '08:00', close: '18:00' }, thu: { open: '10:00', close: '12:00' } },
  };

  it('trims text, and groups consecutive days with equal hours', () => {
    expect(toSchemaFacts(row)).toEqual({
      name: 'Fixture Hauling',
      telephone: '617-555-0199',
      email: 'hello@example.com',
      address: { street: '1 Fixture Way', city: 'Fixtureville', state: 'MA', zip: '02100' },
      hours: [
        { days: ['mon', 'tue'], opens: '08:00', closes: '18:00' },
        { days: ['thu'], opens: '10:00', closes: '12:00' },
      ],
    });
  });

  it('drops blank, invalid and incomplete data instead of guessing', () => {
    const facts = toSchemaFacts({ ...row, name: ' ', phone: '', email: 'not-an-email', zip: '', hours: { monday: { open: '8', close: '6' } } });
    expect(facts).toEqual({ name: null, telephone: null, email: null, address: null, hours: null });
    expect(toSchemaFacts({ ...row, hours: {} }).hours).toBeNull();
  });
});

describe('serializeJsonLd', () => {
  it('cannot close the script element or open a comment, and parses back to the same data', () => {
    const hostile = {
      name: '</script><script>alert(1)</script><!-- & \u2028\u2029',
      nested: { a: '<img src=x onerror=alert(1)>' },
    };
    const text = serializeJsonLd(hostile);
    expect(text).not.toMatch(/[<>&\u2028\u2029]/);
    expect(text.toLowerCase()).not.toContain('</script');
    expect(JSON.parse(text)).toEqual(hostile);
  });
});
