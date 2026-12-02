import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BusinessContact, CountyGroup } from '@/lib/site';

// Fixtures in place of the cached loaders (fictional; 555-01xx is reserved for examples).
const data = vi.hoisted(() => ({ contact: null as BusinessContact | null, groups: [] as CountyGroup[] }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({ getBusinessProfile: async () => data.contact }));
vi.mock('@/lib/service-areas', () => ({ getServiceAreaGroups: async () => data.groups }));

const { default: ServiceAreasPage, metadata } = await import('./page');

const render = async () => renderToStaticMarkup(await ServiceAreasPage());
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");
const town = (name: string, state: string | null = 'MA') => ({ slug: name.toLowerCase(), name, state, county: null });

beforeEach(() => {
  data.contact = { name: 'Fixture Hauling', phone: { display: '617-555-0199', href: 'tel:+16175550199' }, email: null, address: null, hours: null };
  data.groups = [
    { county: 'Fixture County', towns: [town('Fixtureville'), { ...town('Sampletown'), state: null }] },
    { county: 'Other County', towns: [town('Exampleton', 'NH')] },
  ];
});

describe('/service-areas', () => {
  it('has a title, description and canonical URL', () => {
    expect(metadata.title).toBe('Where we work');
    expect(metadata.description).toEqual(expect.any(String));
    expect(metadata.alternates?.canonical).toBe('http://localhost:3000/service-areas');
    expect(metadata.openGraph).toMatchObject({ title: 'Where we work | Junk Removal', url: 'http://localhost:3000/service-areas' });
  });

  it('lists towns with their state, grouped under one h2 per county, after the only h1', async () => {
    const markup = await render();
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).toContain('<h1 id="service-areas-heading">Where we work</h1>');
    const headings = [...markup.matchAll(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/g)].map((m) => [Number(m[1]), text(m[2])]);
    expect(headings).toEqual([
      [1, 'Where we work'],
      [2, 'Fixture County'],
      [2, 'Other County'],
      [2, 'Have something that needs to go?'],
    ]);
    const lists = [...markup.matchAll(/<ul aria-labelledby="(county-heading-\d)"[^>]*>(.*?)<\/ul>/g)];
    expect(lists.map((m) => [m[1], [...m[2].matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((li) => li[1])])).toEqual([
      ['county-heading-0', ['Fixtureville, MA', 'Sampletown']],
      ['county-heading-1', ['Exampleton, NH']],
    ]);
    // Each list is named by the heading with that id.
    for (const [, id] of lists) expect(markup).toContain(`<h2 id="${id}"`);
    expect(markup).not.toContain('data-placeholder');
  });

  it('shows towns as plain text: no town links (town pages are Phase 2)', async () => {
    const markup = await render();
    const listsMarkup = [...markup.matchAll(/<ul aria-labelledby="county[^>]*>.*?<\/ul>/g)].map((m) => m[0]).join('');
    expect(listsMarkup).not.toContain('<a');
    expect(markup).not.toContain('/service-areas/');
  });

  it('sits on the brick texture, and the closing CTA band follows it', async () => {
    const markup = await render();
    expect(markup).toContain('class="brick-pattern"');
    expect(markup.indexOf('class="brick-pattern"')).toBeLessThan(markup.indexOf('id="closing-cta-heading"'));
    expect(markup).toContain('aria-labelledby="service-areas-heading"');
    expect(markup).toContain('aria-labelledby="closing-cta-heading"');
  });

  it('tells visitors outside the list to call or ask, with the number when one can be dialled', async () => {
    const markup = await render();
    expect(text(markup)).toContain("Don't see your town? Call or ask us whether we serve it.");
    expect(markup).toMatch(/<a[^>]*href="tel:\+16175550199"[^>]*>/);
    expect(markup).toMatch(/<a[^>]*href="\/contact"[^>]*>Ask on the contact page<\/a>/);
  });

  it('uses no phone wording without a dialable number', async () => {
    data.contact = { ...data.contact!, phone: { display: 'ask for Sam', href: null } };
    let markup = await render();
    expect(text(markup)).toContain("Don't see your town? Ask us whether we serve it.");
    expect(markup).not.toContain('tel:');
    expect(markup).not.toMatch(/\bCall\b/);
    data.contact = null;
    markup = await render();
    expect(text(markup)).toContain("Don't see your town? Ask us whether we serve it.");
    expect(markup).not.toMatch(/\bCall\b/);
    expect(markup).toContain('Ask on the contact page');
  });

  it('shows one list without a heading when no town has a county', async () => {
    data.groups = [{ county: null, towns: [town('Fixtureville'), town('Sampletown')] }];
    const markup = await render();
    expect(text(markup)).toContain('The towns we serve.');
    expect(markup).toContain('Fixtureville, MA');
    expect(markup).not.toContain('county-heading');
    expect(markup.match(/<h2\b/g)).toHaveLength(1); // the closing CTA's
  });

  it('names the group of towns without a county when others have one', async () => {
    data.groups = [
      { county: 'Fixture County', towns: [town('Fixtureville')] },
      { county: null, towns: [town('Sampletown')] },
    ];
    const markup = await render();
    expect(markup).toContain('>Other towns</h2>');
    expect(text(markup)).toContain('The towns we serve, by county.');
  });

  it('shows a marked placeholder, no list and still the ask line and the closing CTA without towns', async () => {
    data.groups = [];
    const markup = await render();
    expect(markup).toContain('data-placeholder=""');
    expect(markup).toContain('No towns are listed yet. Placeholder: the owner adds them.');
    expect(markup).not.toContain('<ul');
    expect(text(markup)).toContain('Call or ask us whether we serve your town.');
    expect(markup).toContain('id="closing-cta-heading"');
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
  });

  it('renders with no business profile at all', async () => {
    data.contact = null;
    data.groups = [];
    const markup = await render();
    expect(markup).toContain('data-placeholder=""');
    expect(markup).not.toContain('tel:');
  });

  it('keeps long town and county names from overflowing a phone screen', async () => {
    data.groups = [{ county: 'A very long fixture county name '.repeat(5), towns: [town('Fixtureville-with-a-very-long-name'.repeat(3))] }];
    const markup = await render();
    expect(markup).toContain('[overflow-wrap:anywhere]');
  });
});
