import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BusinessContact } from '@/lib/site';

// Fixtures in place of the cached loader (fictional; 555-01xx and example.com are reserved for examples).
const data = vi.hoisted(() => ({ contact: null as BusinessContact | null }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({ getBusinessProfile: async () => data.contact }));
vi.mock('@/lib/services', () => ({
  getServicePages: async () => [{ slug: 'fixture-service', name: 'Fixture service' }],
}));

const { default: ContactPage, metadata } = await import('./page');

const full: BusinessContact = {
  name: 'Fixture Hauling',
  phone: { display: '617-555-0199', href: 'tel:+16175550199' },
  email: 'fixture@example.com',
  address: { street: '1 Fixture Way', locality: 'Boston, MA 02108' },
  hours: [
    { days: 'Mon–Fri', hours: '8:00 AM – 6:00 PM' },
    { days: 'Sat', hours: '9:00 AM – 1:00 PM' },
  ],
};
const empty: BusinessContact = { name: null, phone: null, email: null, address: null, hours: null };

const render = async () => renderToStaticMarkup(await ContactPage());
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'");
const headings = (markup: string) => [...markup.matchAll(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/g)].map((m) => [Number(m[1]), text(m[2])]);

beforeEach(() => {
  data.contact = full;
});

describe('/contact with a full business profile', () => {
  it('has a title, description and canonical URL', () => {
    expect(metadata.title).toBe('Contact');
    expect(metadata.description).toEqual(expect.any(String));
    expect(metadata.alternates?.canonical).toBe('http://localhost:3000/contact');
    expect(metadata.openGraph).toMatchObject({ title: 'Contact | Junk Removal', url: 'http://localhost:3000/contact' });
  });

  it('has one h1, then h2s in order, inside a section named by the h1', async () => {
    const markup = await render();
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).toContain('<h1 id="contact-heading">Contact us</h1>');
    expect(markup).toMatch(/<section [^>]*aria-labelledby="contact-heading"/);
    expect(headings(markup)).toEqual([
      [1, 'Contact us'],
      [2, 'Get a free quote'],
      [2, 'Phone'],
      [2, 'Email'],
      [2, 'Address'],
      [2, 'Hours'],
      [2, 'Map'],
    ]);
  });

  it('shows the phone as a tel: link, the email as a mailto: link, the address and the hours', async () => {
    const markup = await render();
    expect(markup).toMatch(/<a href="tel:\+16175550199"[^>]*>/);
    expect(text(markup)).toContain('617-555-0199');
    expect(markup).toMatch(/<a href="mailto:fixture@example\.com"[^>]*>fixture@example\.com<\/a>/);
    expect(markup).toMatch(/<address[^>]*>1 Fixture Way<br\/><span[^>]*>Boston, MA 02108<\/span><\/address>/);
    expect(markup).toMatch(/<dt[^>]*>Mon–Fri<\/dt><dd>8:00 AM – 6:00 PM<\/dd>/);
    expect(markup).toMatch(/<dt[^>]*>Sat<\/dt><dd>9:00 AM – 1:00 PM<\/dd>/);
    expect(text(markup)).not.toContain('Phone, email, address and hours: placeholder');
  });

  it('keeps every link and button a 48px target', async () => {
    const markup = await render();
    const controls = [...markup.matchAll(/<(a|button)\b[^>]*>/g)].map((m) => m[0]);
    expect(controls.length).toBeGreaterThanOrEqual(5); // phone, email, Call, Show map, Open in Maps
    for (const control of controls) expect(control, control).toMatch(/min-h-touch/);
  });

  it('puts the quote panel in the right-hand 24rem column from 1024px, after the heading on phones', async () => {
    const markup = await render();
    expect(markup).toContain('lg:grid-cols-[minmax(0,1fr)_24rem]');
    expect(markup).toContain('lg:grid-rows-[auto_1fr]');
    // Source order is the phone order: heading, quote panel, details.
    const order = ['id="contact-heading"', 'id="quote-panel-heading"', '>Phone</h2>', 'id="map-heading"'].map((needle) => markup.indexOf(needle));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const panel = markup.match(/<div class="([^"]*shadow-float[^"]*)"/)?.[1] ?? '';
    expect(panel).toContain('lg:col-start-2');
    expect(panel).toContain('lg:row-span-2');
    expect(panel).not.toContain('hidden'); // visible on phones too: the quote button leads here
  });

  it('renders the quote form in the panel, with the active services and no link back to this page', async () => {
    const markup = await render();
    const panel = markup.match(/<section aria-labelledby="quote-panel-heading">[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(panel).toMatch(/<form[^>]*aria-labelledby="quote-panel-heading"/);
    expect(panel).toContain('<option value="fixture-service">Fixture service</option>');
    expect(panel).not.toContain('href="/contact"');
    expect(panel).not.toContain('data-placeholder');
  });

  it('makes no third-party request while loading: no iframe, image or script, and the embed URL is nowhere in the page', async () => {
    const markup = await render();
    expect(markup).not.toMatch(/<(iframe|img|script|embed|object|video)\b/);
    expect(markup).not.toContain('output=embed');
    expect(markup).toMatch(/<button type="button"[^>]*>Show map<\/button>/);
    expect(markup).toContain('Open in Maps');
    const external = [...markup.matchAll(/\b(?:href|src)="(https?:[^"]+)"/g)].map((m) => m[1]);
    expect(external).toHaveLength(1); // only the Open in Maps link (a plain link: nothing is fetched)
    expect(external[0]).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
  });

  it('has no brick texture (it belongs to the hero and Where we work only)', async () => {
    expect(await render()).not.toContain('brick-pattern');
  });
});

describe('/contact with missing profile fields', () => {
  it('leaves out the phone block, and the quote panel then has no Call button or phone wording', async () => {
    data.contact = { ...full, phone: null };
    const markup = await render();
    expect(headings(markup).map(([, name]) => name)).not.toContain('Phone');
    expect(markup).not.toContain('tel:');
    expect(text(markup)).not.toContain('Call');
    expect(text(markup)).toContain('fixture@example.com');
  });

  it('shows an undialable phone as plain text, not a link', async () => {
    data.contact = { ...full, phone: { display: 'ask for Sam', href: null } };
    const markup = await render();
    expect(text(markup)).toContain('ask for Sam');
    expect(markup).not.toContain('tel:');
    expect(text(markup)).not.toContain('Call us');
  });

  it('leaves out the email block', async () => {
    data.contact = { ...full, email: null };
    const markup = await render();
    expect(headings(markup).map(([, name]) => name)).not.toContain('Email');
    expect(markup).not.toContain('mailto:');
  });

  it('leaves out the hours block', async () => {
    data.contact = { ...full, hours: null };
    const markup = await render();
    expect(headings(markup).map(([, name]) => name)).not.toContain('Hours');
    expect(markup).not.toContain('<dl');
  });

  it('leaves out the address and the whole map without an address', async () => {
    data.contact = { ...full, address: null };
    const markup = await render();
    const names = headings(markup).map(([, name]) => name);
    expect(names).not.toContain('Address');
    expect(names).not.toContain('Map');
    expect(markup).not.toContain('<address');
    expect(markup).not.toContain('Show map');
    expect(markup).not.toContain('Open in Maps');
    expect(markup).not.toContain('google.com');
    expect(text(markup)).toContain('617-555-0199');
  });

  it('keeps the page whole when only one block is present', async () => {
    data.contact = { ...empty, hours: [{ days: 'Mon', hours: '8:00 AM – 6:00 PM' }] };
    const markup = await render();
    expect(headings(markup)).toEqual([
      [1, 'Contact us'],
      [2, 'Get a free quote'],
      [2, 'Hours'],
    ]);
    expect(text(markup)).not.toContain('Phone, email, address and hours: placeholder');
  });
});

describe('/contact with no data', () => {
  it.each([
    ['an empty profile', empty],
    ['no profile row', null],
  ])('shows marked placeholders and no contact block, map or phone wording with %s', async (_name, contact) => {
    data.contact = contact;
    const markup = await render();
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(headings(markup)).toEqual([
      [1, 'Contact us'],
      [2, 'Get a free quote'],
    ]);
    expect(markup.match(/data-placeholder=""/g)).toHaveLength(1); // the details
    expect(text(markup)).toContain('Phone, email, address and hours: placeholder, the owner adds them.');
    expect(markup).toMatch(/<form\b/);
    expect(markup).not.toMatch(/tel:|mailto:|<address|<dl|google\.com/);
    expect(markup.match(/<button\b/g)).toHaveLength(1); // the form's submit button only
    expect(text(markup)).not.toContain('Call');
  });
});
