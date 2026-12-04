import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BRAND_NAME, type BusinessContact } from '@/lib/site';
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

  it('falls back to the brand name for the wordmark, with the mark in the header only', () => {
    expect(BRAND_NAME).toBe('Junk Fleet');
    expect(header).toContain(BRAND_NAME);
    expect(header).toContain('/brand/mark-light.svg');
    expect(header).not.toContain('data-placeholder');
    expect(footer).toContain(BRAND_NAME);
    expect(footer).not.toContain('/brand/mark');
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

  it('hides every Services link when no service has a page (no link to an empty list)', () => {
    expect(header).not.toContain('Services');
    expect(footer).not.toContain('Services');
    expect(header).not.toContain('/services');
    expect(footer).not.toContain('/services');
  });
});

describe('site chrome with a BusinessProfile row', () => {
  const header = html(<SiteHeader contact={contact} services={services} />);
  const footer = html(<SiteFooter contact={contact} services={services} />);
  const callBar = html(<CallBar contact={contact} />);

  it('uses the business name for the wordmark', () => {
    expect(header).toContain('Fixture Hauling');
    expect(header).not.toContain(BRAND_NAME);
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

describe('service links (SERVICE_PAGES_LIVE)', () => {
  const twoServices = [...services, { href: '/services/fixture-hauling', label: 'Fixture hauling' }];
  const mobileRow = (markup: string) => markup.match(/<nav aria-label="Main" class="[^"]*lg:hidden[^"]*">[\s\S]*?<\/nav>/)?.[0] ?? '';
  const desktopNav = (markup: string) => markup.match(/<nav aria-label="Main" class="hidden lg:block">[\s\S]*?<\/nav>/)?.[0] ?? '';
  const anchor = (markup: string, label: string) => markup.match(new RegExp(`<a [^>]*>${label}</a>`))?.[0] ?? '';

  it('puts Services, Where we work and Contact in one row of plain links below 1024px', () => {
    const row = mobileRow(html(<SiteHeader contact={contact} services={twoServices} />));
    expect(row).not.toBe('');
    const links = [...row.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => [m[1], m[2]]);
    expect(links).toEqual([
      ['/services', 'Services'],
      ['/service-areas', 'Where we work'],
      ['/contact', 'Contact'],
    ]);
    // 48px targets (min-h-touch) on every link; no menu, no JavaScript toggle.
    expect(row.match(/min-h-touch/g)).toHaveLength(3);
    expect(row).not.toContain('<details');
  });

  it('opens a Services menu from 1024px with every service page and All services last', () => {
    const nav = desktopNav(html(<SiteHeader contact={contact} services={twoServices} />));
    expect(nav).toContain('<details');
    expect(nav).toMatch(/<summary[^>]*>Services/);
    const hrefs = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toEqual(['/services/fixture-cleanouts', '/services/fixture-hauling', '/services', '/service-areas', '/contact']);
    expect(nav).toMatch(/<a [^>]*href="\/services"[^>]*>All services<\/a>/);
  });

  it('sizes the menu to its longest name (up to 20rem) and pads each item, so names never run together (QA ISSUE-001)', () => {
    const nav = desktopNav(html(<SiteHeader contact={contact} services={twoServices} />));
    expect(nav).toMatch(/<ul class="[^"]*\bw-max\b[^"]*\bmin-w-56\b[^"]*\bmax-w-80\b/);
    const menu = nav.match(/<details[\s\S]*?<\/details>/)?.[0] ?? '';
    const items = [...menu.matchAll(/<li[^>]*><a [^>]*class="([^"]*)"/g)].map((m) => m[1]);
    expect(items).toHaveLength(3);
    for (const classes of items) expect(classes).toMatch(/\bpy-xs\b/);
  });

  it('marks the Services summary as the current section on /services and service pages only (QA ISSUE-002)', () => {
    const summary = (path: string) => {
      pathname.current = path;
      return desktopNav(html(<SiteHeader contact={contact} services={twoServices} />)).match(/<summary[^>]*>/)?.[0] ?? '';
    };
    expect(summary('/services/fixture-cleanouts')).toContain('aria-current="true"');
    expect(summary('/services')).toContain('aria-current="true"');
    expect(summary('/')).not.toContain('aria-current');
    expect(summary('/service-areas')).not.toContain('aria-current');
    expect(summary('/servicesx')).not.toContain('aria-current');
    expect(summary('/services/fixture-cleanouts')).toMatch(/aria-\[current=true\]:text-primary aria-\[current=true\]:underline/);
  });

  it('groups the footer links under Services and Find us, each nav named by its own heading', () => {
    const footer = html(<SiteFooter contact={contact} services={twoServices} />);
    const group = (label: string) => {
      const heading = footer.match(new RegExp(`<h2 id="([^"]+)" class="text-h3">${label}</h2>`));
      expect(heading, `the "${label}" heading`).not.toBeNull();
      const id = heading![1];
      const nav = footer.match(new RegExp(`<nav aria-labelledby="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">[\\s\\S]*?</nav>`));
      expect(nav, `the nav labelled by "${label}"`).not.toBeNull();
      return [...nav![0].matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    };
    expect(group('Services')).toEqual(['/services/fixture-cleanouts', '/services/fixture-hauling', '/services']);
    expect(group('Find us')).toEqual(['/service-areas', '/contact']);
  });

  it('gives every footer instance its own heading ids, so two footers on one page share none', () => {
    const ids = (markup: string) => [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const both = html(
      <>
        <SiteFooter contact={contact} services={twoServices} />
        <SiteFooter contact={null} services={twoServices} />
      </>,
    );
    const all = ids(both);
    expect(all.length).toBeGreaterThanOrEqual(4);
    expect(new Set(all).size).toBe(all.length);
  });

  it('on a service page marks that service and the Services row link, but not All services', () => {
    pathname.current = '/services/fixture-cleanouts';
    const header = html(<SiteHeader contact={contact} services={twoServices} />);
    const footer = html(<SiteFooter contact={contact} services={twoServices} />);
    expect(anchor(mobileRow(header), 'Services')).toContain('aria-current="page"');
    expect(anchor(desktopNav(header), 'Fixture cleanouts')).toContain('aria-current="page"');
    expect(anchor(desktopNav(header), 'Fixture hauling')).not.toContain('aria-current');
    expect(anchor(desktopNav(header), 'All services')).not.toContain('aria-current');
    expect(anchor(footer, 'Fixture cleanouts')).toContain('aria-current="page"');
    expect(anchor(footer, 'All services')).not.toContain('aria-current');
  });

  it('on /services marks All services and the Services row link', () => {
    pathname.current = '/services';
    const header = html(<SiteHeader contact={contact} services={twoServices} />);
    expect(anchor(mobileRow(header), 'Services')).toContain('aria-current="page"');
    expect(anchor(desktopNav(header), 'All services')).toContain('aria-current="page"');
    expect(anchor(desktopNav(header), 'Fixture cleanouts')).not.toContain('aria-current');
  });

  it('keeps Where we work and Contact in the phone row without services', () => {
    const row = mobileRow(html(<SiteHeader contact={null} services={[]} />));
    expect([...row.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(['/service-areas', '/contact']);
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
