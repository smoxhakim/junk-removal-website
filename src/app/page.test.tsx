import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NO_TRUST_FACTS, type BusinessContact, type BusinessSchemaFacts, type ServiceSummary, type Town, type TrustFacts } from '@/lib/site';

// The page's loaders read the database through Next's data cache; here they are
// replaced by fixtures (fictional; 555-01xx is reserved for examples).
const data = vi.hoisted(() => ({
  contact: null as BusinessContact | null,
  facts: null as TrustFacts | null,
  schema: null as BusinessSchemaFacts | null,
  services: [] as ServiceSummary[],
  towns: [] as Town[],
}));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({
  getBusinessProfile: async () => data.contact,
  getTrustFacts: async () => data.facts,
  getBusinessSchemaFacts: async () => data.schema,
}));
vi.mock('@/lib/services', () => ({ getServiceSummaries: async () => data.services }));
vi.mock('@/lib/service-areas', () => ({ getActiveTowns: async () => data.towns }));

const { default: HomePage } = await import('./page');

const contact: BusinessContact = {
  name: 'Fixture Hauling',
  phone: { display: '617-555-0199', href: 'tel:+16175550199' },
  email: null,
  address: null,
  hours: null,
};

async function render() {
  return renderToStaticMarkup(await HomePage());
}

const visibleText = (markup: string) =>
  markup
    .replace(/<link[^>]*>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

beforeEach(() => {
  data.contact = contact;
  data.facts = NO_TRUST_FACTS;
  data.schema = null;
  data.services = [
    { slug: 'fixture-cleanouts', name: 'Fixture cleanouts', description: 'Fixture description.' },
    { slug: 'fixture-hauling', name: 'Fixture hauling', description: null },
  ];
  data.towns = [{ slug: 'fixtureville', name: 'Fixtureville' }];
});

describe('homepage structure', () => {
  it('has one h1 and never skips a heading level', async () => {
    const markup = await render();
    const levels = [...markup.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]).toBeLessThanOrEqual(1));
  });

  it('labels every section with a heading that exists, and repeats no id', async () => {
    const markup = await render();
    const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    const sections = [...markup.matchAll(/<section\b[^>]*>/g)].map((match) => match[0]);
    expect(sections.length).toBeGreaterThanOrEqual(7);
    for (const section of sections) {
      const label = section.match(/aria-labelledby="([^"]+)"/)?.[1];
      expect(label, section).toBeDefined();
      expect(ids).toContain(label);
    }
  });

  it('orders the sections as DESIGN.md lays them out', async () => {
    const markup = await render();
    const order = ['hero-heading', 'trust-facts-heading', 'quote-panel-heading', 'how-it-works-heading', 'services-heading', 'where-we-work-heading', 'crew-heading', 'closing-cta-heading'];
    const positions = order.map((id) => markup.indexOf(`id="${id}"`));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('reveals every section below the hero, and nothing in the hero', async () => {
    const markup = await render();
    const hero = markup.slice(0, markup.indexOf('<section', markup.indexOf('quote-panel-heading">')));
    expect(hero).not.toContain('reveal');
    expect(markup.match(/class="reveal/g)).toHaveLength(5);
  });
});

describe('homepage without a dialable phone (QA-001)', () => {
  it('never offers calling', async () => {
    for (const phone of [null, { display: 'ask for Sam', href: null }]) {
      data.contact = phone ? { ...contact, phone } : null;
      const copy = visibleText(await render());
      expect(copy).not.toMatch(/by phone|\bcall\b/i);
    }
  });

  it('offers calling when the number can be dialled', async () => {
    const copy = visibleText(await render());
    // Hero paragraph and closing band (the hero's quote panel is the form now).
    expect(copy.match(/by phone/g)).toHaveLength(2);
    expect(copy).toContain('or a phone call');
  });
});

describe('services now that service pages are live (SERVICE_PAGES_LIVE = true)', () => {
  it('links each service card to its page and offers the list of all services', async () => {
    const markup = await render();
    expect(markup).toMatch(/<a[^>]*href="\/services\/fixture-cleanouts"[^>]*>Fixture cleanouts<\/a>/);
    expect(markup).toMatch(/<a[^>]*href="\/services\/fixture-hauling"[^>]*>Fixture hauling<\/a>/);
    expect(markup).toMatch(/<a[^>]*href="\/services"[^>]*>See all services<\/a>/);
  });
});

describe('homepage with empty tables', () => {
  it('omits the services and service-area sections and marks every owner fact as a placeholder', async () => {
    data.contact = null;
    data.services = [];
    data.towns = [];
    const markup = await render();
    expect(markup).not.toContain('services-heading');
    expect(markup).not.toContain('where-we-work-heading');
    expect(markup).not.toContain('tel:');
    expect(markup).toContain('id="hero-heading"');
    expect(markup).toContain('id="how-it-works-heading"');
    expect(markup).toContain('id="crew-heading"');
    expect(markup).toContain('id="closing-cta-heading"');
    // Hero photo, five trust facts, crew introduction and two crew portraits.
    expect(markup.match(/data-placeholder=""/g)).toHaveLength(9);
  });
});

describe('homepage copy (CLAUDE.md "No fake data", task rule 12)', () => {
  it('makes no claim the owner has not confirmed', async () => {
    const copy = visibleText(await render());
    const unconfirmed = [
      /same[- ]?day/i,
      /same[- ]?week/i,
      /next[- ]day/i,
      /\$\s?\d/,
      /price range/i,
      /\breviews?\b/i,
      /\bratings?\b/i,
      /★|☆/,
      /licensed/i,
      /\binsured\b/i,
      /\d+\+?\s*years?\b/i,
      /send (us )?(a )?photos?/i,
      /upload/i,
      /\bfast\b/i,
      /minutes?\b/i,
    ];
    for (const claim of unconfirmed) expect(copy, String(claim)).not.toMatch(claim);
  });

  it('labels the quote button "Get a free quote" everywhere', async () => {
    const markup = await render();
    expect(markup.match(/>Get a free quote<\/a>/g)).toHaveLength(2); // hero and closing band
    expect(markup).toContain('>Get my free quote</button>'); // the hero form
  });
});

describe('homepage LocalBusiness JSON-LD (task 11)', () => {
  const scripts = (markup: string) => [...markup.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);

  it('renders one script from the profile and the active towns', async () => {
    data.schema = {
      name: 'Fixture Hauling',
      telephone: '617-555-0199',
      email: null,
      address: null,
      hours: [{ days: ['mon', 'tue'], opens: '08:00', closes: '18:00' }],
    };
    const found = scripts(await render());
    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0])).toEqual({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Fixture Hauling',
      url: 'http://localhost:3000',
      telephone: '617-555-0199',
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday'], opens: '08:00', closes: '18:00' },
      ],
      areaServed: [{ '@type': 'City', name: 'Fixtureville' }],
    });
  });

  it('renders no JSON-LD without a profile row', async () => {
    data.schema = null;
    expect(scripts(await render())).toEqual([]);
  });

  it('cannot be broken out of by database text', async () => {
    data.schema = { name: '</script><b>x', telephone: null, email: null, address: null, hours: null };
    const markup = await render();
    const found = scripts(markup);
    expect(found).toHaveLength(1);
    expect(JSON.parse(found[0]).name).toBe('</script><b>x');
    expect(markup.match(/<script/g)?.length).toBe(1);
  });
});

describe('homepage metadata', () => {
  it('has the default title, a description and the root canonical URL', async () => {
    const { metadata } = await import('./page');
    expect(metadata.title).toEqual({ absolute: 'Junk Removal | Greater Boston' });
    expect(metadata.description).toEqual(expect.any(String));
    expect(metadata.alternates?.canonical).toBe('http://localhost:3000/');
  });
});
