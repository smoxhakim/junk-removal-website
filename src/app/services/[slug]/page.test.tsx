import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DRAFT_SERVICE_COPY, SEED_SERVICES } from '../../../../prisma/seed-data';
import type { BusinessContact, ServicePage, Town } from '@/lib/site';

// The page's loaders read the database through Next's data cache; here they are
// replaced by fixtures (fictional; 555-01xx is reserved for examples).
const data = vi.hoisted(() => ({
  contact: null as BusinessContact | null,
  services: [] as ServicePage[],
  built: [] as string[],
  towns: [] as Town[],
}));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({ getBusinessProfile: async () => data.contact }));
vi.mock('@/lib/service-areas', () => ({ getActiveTowns: async () => data.towns }));
vi.mock('@/lib/services', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/services')>();
  return {
    toServiceSummary: actual.toServiceSummary,
    getBuiltServiceSlugs: async () => data.built,
    getServicePages: async () => data.services,
    getServicePage: async (slug: string) => data.services.find((service) => service.slug === slug) ?? null,
  };
});
class NotFound extends Error {}
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new NotFound();
  },
  usePathname: () => '/',
}));

const page = await import('./page');
const ServicePageRoute = page.default;

const contact: BusinessContact = {
  name: 'Fixture Hauling',
  phone: { display: '617-555-0199', href: 'tel:+16175550199' },
  email: null,
  address: null,
  hours: null,
};

const service = (slug: string, overrides: Partial<ServicePage> = {}): ServicePage => ({
  slug,
  name: `Fixture ${slug}`,
  shortDescription: `Fixture short description of ${slug}.`,
  longDescription: 'Fixture first paragraph.\n\nFixture second paragraph.',
  processSteps: [
    { title: 'Fixture step one', body: 'Fixture body one.' },
    { title: 'Fixture step two', body: 'Fixture body two.' },
    { title: 'Fixture step three', body: '' },
  ],
  pricingGuidance: null,
  heroImage: null,
  metaTitle: null,
  metaDescription: null,
  ...overrides,
});

async function render(slug = 'alpha') {
  return renderToStaticMarkup(await ServicePageRoute({ params: Promise.resolve({ slug }) }));
}

const visibleText = (markup: string) =>
  markup
    .replace(/<link[^>]*>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

beforeEach(() => {
  data.contact = contact;
  data.services = [service('alpha'), service('beta'), service('gamma')];
  data.built = ['alpha', 'beta', 'gamma'];
  data.towns = [{ slug: 'fixtureville', name: 'Fixtureville' }];
});

describe('routing', () => {
  it('prerenders exactly the slugs this build found, and renders no other slug on demand', async () => {
    expect(await page.generateStaticParams()).toEqual([{ slug: 'alpha' }, { slug: 'beta' }, { slug: 'gamma' }]);
    expect(page.dynamicParams).toBe(false);
  });

  it('is a 404 for an unknown slug', async () => {
    await expect(render('no-such-service')).rejects.toBeInstanceOf(NotFound);
  });

  it('is a 404 for a built service that was switched off since (it left the active list)', async () => {
    data.services = [service('beta')];
    await expect(render('alpha')).rejects.toBeInstanceOf(NotFound);
  });

  it('builds each page\'s metadata from the service, and gives an unknown slug none', async () => {
    const meta = await page.generateMetadata({ params: Promise.resolve({ slug: 'alpha' }) });
    expect(meta.title).toBe('Fixture alpha');
    expect(meta.description).toBe('Fixture alpha: Fixture short description of alpha.');
    expect(meta.alternates?.canonical).toBe('http://localhost:3000/services/alpha');
    expect(await page.generateMetadata({ params: Promise.resolve({ slug: 'nope' }) })).toEqual({});
  });
});

describe('service page structure', () => {
  it('has one h1 (the service name) and never skips a heading level', async () => {
    const markup = await render();
    expect(markup).toContain('<h1 id="service-heading" class="[overflow-wrap:anywhere]">Fixture alpha</h1>');
    const levels = [...markup.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level - levels[i]).toBeLessThanOrEqual(1));
  });

  it('labels every section with a heading that exists, and repeats no id', async () => {
    const markup = await render();
    const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, labelledBy] of markup.matchAll(/aria-labelledby="([^"]+)"/g)) expect(ids).toContain(labelledBy);
  });

  it('shows the sections in DESIGN.md order', async () => {
    const markup = await render();
    const order = [
      'service-heading',
      'quote-panel-heading',
      'about-heading',
      'process-heading',
      'items-heading',
      'pricing-heading',
      'other-services-heading',
      'where-we-work-heading',
      'closing-cta-heading',
    ];
    const positions = order.map((id) => markup.indexOf(`id="${id}"`));
    positions.forEach((position) => expect(position).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('renders the long description as paragraphs and the steps as a numbered list', async () => {
    const markup = await render();
    expect(markup).toContain('<p>Fixture first paragraph.</p><p>Fixture second paragraph.</p>');
    expect(markup).toMatch(/<ol class="mt-lg grid gap-lg md:grid-cols-3">/);
    expect(markup.match(/<h3>Fixture step (one|two|three)<\/h3>/g)).toHaveLength(3);
    expect(markup).toContain('Fixture body one.');
    // A step without a body shows its title only.
    expect(markup).toMatch(/<h3>Fixture step three<\/h3><\/div>/);
  });

  it('offers the quote and the call in the hero and the closing band, and the form in the hero', async () => {
    const markup = await render();
    expect(markup.match(/href="\/contact"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(markup.match(/href="tel:\+16175550199"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(markup).toMatch(/<form[^>]*aria-labelledby="quote-panel-heading"/);
    // This page's service is preselected in the form's list.
    expect(markup).toMatch(/<option value="alpha" selected="">/);
  });
});

describe('links (no dead links)', () => {
  it('links to the other services (not itself), all services and where we work', async () => {
    const markup = await render();
    expect(markup).toMatch(/<a[^>]*href="\/services\/beta"[^>]*>Fixture beta<\/a>/);
    expect(markup).toMatch(/<a[^>]*href="\/services\/gamma"[^>]*>Fixture gamma<\/a>/);
    expect(markup).not.toContain('href="/services/alpha"');
    expect(markup).toMatch(/<a[^>]*href="\/services"[^>]*>See all services<\/a>/);
    expect(markup).toMatch(/<a[^>]*href="\/service-areas"[^>]*>See every town we serve<\/a>/);
  });

  it('links only to routes that exist', async () => {
    const markup = await render();
    const routes = new Set(['/contact', '/services', '/service-areas', '/services/beta', '/services/gamma']);
    for (const [, href] of markup.matchAll(/href="([^"]+)"/g)) {
      if (href.startsWith('tel:')) continue;
      expect(routes).toContain(href);
    }
  });

  it('omits Other services when it is the only service, and Where we work without towns', async () => {
    data.services = [service('alpha')];
    data.built = ['alpha'];
    data.towns = [];
    const markup = await render();
    expect(markup).not.toContain('other-services-heading');
    expect(markup).not.toContain('where-we-work-heading');
    expect(markup).not.toContain('/services/');
    expect(markup).toContain('id="closing-cta-heading"');
  });
});

describe('owner content and placeholders', () => {
  it('marks pricing, the item lists and the photo as placeholders when the owner has not supplied them', async () => {
    const markup = await render();
    expect(markup.match(/data-placeholder=""/g)).toHaveLength(3);
    expect(visibleText(markup)).toContain('Pricing guidance for this service. Placeholder: owner to confirm');
    expect(visibleText(markup)).toContain('Items we take and items we leave for this service. Placeholder: owner to confirm');
    expect(markup).toContain('aria-label="Photo placeholder: real photo from the owner"');
  });

  it('shows the owner pricing guidance (Markdown) instead of its placeholder', async () => {
    data.services = [service('alpha', { pricingGuidance: 'Fixture pricing **guidance**.' }), service('beta')];
    const markup = await render();
    expect(markup).toContain('<p>Fixture pricing <strong>guidance</strong>.</p>');
    expect(markup).not.toContain('Pricing guidance for this service.');
    expect(markup.match(/data-placeholder=""/g)).toHaveLength(2);
  });

  it('keeps every section with a marked placeholder when optional fields are missing', async () => {
    data.services = [
      service('alpha', { shortDescription: null, longDescription: null, processSteps: [], pricingGuidance: null, heroImage: null }),
    ];
    data.built = ['alpha'];
    const markup = await render();
    const text = visibleText(markup);
    expect(text).toContain('Short description. Placeholder: the owner writes this.');
    expect(text).toContain('Service description. Placeholder: the owner writes this.');
    expect(text).toContain('Process steps. Placeholder: the owner writes this.');
    // Short and long description, steps, items, pricing and the photo.
    expect(markup.match(/data-placeholder=""/g)).toHaveLength(6);
    expect(markup).not.toContain('<ol');
  });

  it("shows the owner's hero photo with alt text and preloads it (the LCP element)", async () => {
    data.services = [service('alpha', { heroImage: 'https://pub-fixture.r2.dev/jobs/alpha.jpg' })];
    data.built = ['alpha'];
    const markup = await render();
    expect(markup).toMatch(/<img[^>]*alt="Fixture alpha job photo"/);
    expect(markup).toContain('pub-fixture.r2.dev');
    expect(markup).not.toContain('Job photo</p>');
  });

  it('shows no call button without a dialable phone number', async () => {
    data.contact = null;
    const markup = await render();
    expect(markup).not.toContain('tel:');
    expect(markup).toContain('href="/contact"');
  });
});

describe('the draft seed copy on a real page (CLAUDE.md "No fake data")', () => {
  it.each(SEED_SERVICES.map((seed) => [seed.slug, seed] as const))('%s makes no claim the owner has not confirmed', async (slug, seed) => {
    const draft = DRAFT_SERVICE_COPY[slug];
    data.services = [
      {
        slug,
        name: seed.name,
        shortDescription: seed.shortDescription,
        longDescription: draft.longDescription,
        processSteps: draft.processSteps,
        pricingGuidance: null,
        heroImage: null,
        metaTitle: null,
        metaDescription: null,
      },
    ];
    data.built = [slug];
    const copy = visibleText(await render(slug));
    const unconfirmed = [
      /same[- ]?day/i,
      /same[- ]?week/i,
      /next[- ]day/i,
      /\$\s?\d/,
      /\d+\s?%/,
      /price range/i,
      /\breviews?\b/i,
      /\brated\b/i,
      /\bstars?\b/i,
      /licen[cs]ed/i,
      /\binsured\b/i,
      /guarantee/i,
      /\beco\b|eco-friendly/i,
      /recycl/i,
      /donat/i,
      /send (us )?a photo|photo quote|from a photo/i,
      /within \d|in \d+ (minutes|hours)/i,
    ];
    for (const pattern of unconfirmed) expect(copy).not.toMatch(pattern);
  });
});
