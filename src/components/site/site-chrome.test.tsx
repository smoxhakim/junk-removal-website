import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUSINESS_NAME_PLACEHOLDER, type BusinessContact } from '@/lib/site';
import { CallBar } from './call-bar';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

// No Prisma mock: the chrome must not import the database client (see imports.test.ts).
const pathname = vi.hoisted(() => ({ current: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

// Test fixture (fictional; 555-01xx and example.com are reserved for examples).
const contact: BusinessContact = {
  name: 'Fixture Hauling',
  phone: { display: '617-555-0199', href: 'tel:+16175550199' },
  email: 'fixture@example.com',
  address: { street: '1 Fixture Way', locality: 'Boston, MA 02108' },
  hours: [
    { days: 'Mon–Fri', hours: '8:00 AM – 6:00 PM' },
    { days: 'Sat', hours: '9:00 AM – 3:00 PM' },
  ],
};
const services = [{ href: '/services/fixture-cleanouts', label: 'Fixture cleanouts' }];

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
const text = (markup: string) => markup.replace(/<[^>]+>/g, '');

afterEach(() => {
  pathname.current = '/';
});

describe('site chrome without a BusinessProfile row', () => {
  const header = html(<SiteHeader contact={null} services={[]} />);
  const footer = html(<SiteFooter contact={null} services={[]} />);
  const callBar = html(<CallBar contact={null} />);

  it('shows the marked placeholder wordmark', () => {
    expect(header).toContain(BUSINESS_NAME_PLACEHOLDER);
    expect(header).toContain('data-placeholder=""');
    expect(footer).toContain(BUSINESS_NAME_PLACEHOLDER);
  });

  it('renders no phone link, call button, address, email or hours', () => {
    for (const markup of [header, footer, callBar]) {
      expect(markup).not.toContain('tel:');
      expect(markup).not.toContain('mailto:');
    }
    expect(footer).not.toContain('<address');
    expect(footer).not.toContain('Hours');
    expect(callBar).not.toContain('Call now');
  });

  it('still offers the quote link and the existing pages', () => {
    expect(callBar).toMatch(/<a[^>]*href="\/contact"[^>]*>Free quote<\/a>/);
    expect(header).toMatch(/href="\/contact"[^>]*>Get a free quote/);
    expect(footer).toContain('href="/service-areas"');
    expect(footer).toContain('href="/contact"');
  });

  it('hides Services when no service is active', () => {
    expect(header).not.toContain('Services');
    expect(footer).not.toContain('/services/');
  });
});

describe('site chrome with a BusinessProfile row', () => {
  const header = html(<SiteHeader contact={contact} services={services} />);
  const footer = html(<SiteFooter contact={contact} services={services} />);
  const callBar = html(<CallBar contact={contact} />);

  it('uses the business name for the wordmark', () => {
    expect(header).toContain('Fixture Hauling');
    expect(header).not.toContain(BUSINESS_NAME_PLACEHOLDER);
  });

  it('links the phone number in the header and footer', () => {
    expect(header).toMatch(/<a href="tel:\+16175550199"[^>]*>(?:<span[^>]*>)+617-555-0199(?:<\/span>)+<\/a>/);
    expect(footer).toContain('href="tel:+16175550199"');
  });

  it('puts Call now and Free quote in the call bar', () => {
    expect(callBar).toMatch(/<a[^>]*href="tel:\+16175550199"[^>]*aria-label="Call now, 617-555-0199"[^>]*>Call now<\/a>/);
    expect(callBar).toContain('grid-cols-2');
    expect(callBar).toContain('Free quote');
  });

  it('shows address, email and grouped hours in the footer', () => {
    expect(footer).toContain('<address');
    expect(footer).toContain('1 Fixture Way');
    expect(footer).toContain('Boston, MA 02108');
    expect(footer).toContain('href="mailto:fixture@example.com"');
    expect(footer).toContain('<dt class="font-semibold">Mon–Fri</dt><dd>8:00 AM – 6:00 PM</dd>');
  });

  it('lists active services in the header menu and the footer', () => {
    expect(header).toContain('<summary');
    expect(header).toContain('href="/services/fixture-cleanouts"');
    expect(footer).toContain('href="/services/fixture-cleanouts"');
  });

  it('shows an undiallable phone as text with no call button', () => {
    const textOnly = { ...contact, phone: { display: 'ask for Sam', href: null } };
    const textHeader = html(<SiteHeader contact={textOnly} services={[]} />);
    expect(text(textHeader)).toContain('ask for Sam');
    expect(textHeader).not.toContain('tel:');
    const bar = html(<CallBar contact={textOnly} />);
    expect(bar).not.toContain('Call now');
    expect(bar).toContain('grid-cols-1');
  });
});

describe('a long phone number (BusinessProfile.phone holds up to 32 characters)', () => {
  const long = { ...contact, phone: { display: '+1 (617) 555-0199 extension 12345', href: 'tel:+16175550199;ext=12345' } };

  it('wraps only at its spaces, never inside a group of digits or at a hyphen', () => {
    const header = html(<SiteHeader contact={long} services={[]} />);
    expect(header).toContain(
      '<span class="whitespace-nowrap">+1</span> <span class="whitespace-nowrap">(617)</span> ' +
        '<span class="whitespace-nowrap">555-0199</span> <span class="whitespace-nowrap">extension</span> ' +
        '<span class="whitespace-nowrap">12345</span>',
    );
    expect(text(header)).toContain('+1 (617) 555-0199 extension 12345');
  });

  it('moves to its own header line instead of squeezing the wordmark', () => {
    // The row wraps; below 1024px the wordmark claims at least 9rem (basis-36) and grows.
    const header = html(<SiteHeader contact={long} services={[]} />);
    expect(header).toMatch(/<div class="[^"]*\bflex-wrap\b/);
    expect(header).toMatch(/<a [^>]*class="[^"]*\bgrow basis-36 lg:grow-0 lg:basis-auto\b/);
    expect(header).toMatch(/<div class="ml-auto flex min-w-0 /);
  });
});

describe('navigation', () => {
  it('marks the current page with aria-current', () => {
    pathname.current = '/contact';
    const header = html(<SiteHeader contact={null} services={[]} />);
    const link = (label: string) => header.match(new RegExp(`<a [^>]*>${label}</a>`))?.[0] ?? '';
    expect(link('Contact')).toContain('href="/contact"');
    expect(link('Contact')).toContain('aria-current="page"');
    expect(link('Where we work')).not.toContain('aria-current');
  });
});
