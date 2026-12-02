import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BusinessContact, ServiceSummary } from '@/lib/site';

// Fixtures in place of the cached loaders (fictional; 555-01xx is reserved for examples).
const data = vi.hoisted(() => ({ contact: null as BusinessContact | null, services: [] as ServiceSummary[] }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({ getBusinessProfile: async () => data.contact }));
vi.mock('@/lib/services', () => ({ getServiceSummaries: async () => data.services }));

const { default: ServicesPage, metadata } = await import('./page');

const render = async () => renderToStaticMarkup(await ServicesPage());

beforeEach(() => {
  data.contact = { name: 'Fixture Hauling', phone: { display: '617-555-0199', href: 'tel:+16175550199' }, email: null, address: null, hours: null };
  data.services = [
    { slug: 'fixture-cleanouts', name: 'Fixture cleanouts', description: 'Fixture description.' },
    { slug: 'fixture-hauling', name: 'Fixture hauling', description: null },
  ];
});

describe('/services', () => {
  it('has a title, description and canonical URL', () => {
    expect(metadata.title).toBe('Services');
    expect(metadata.description).toEqual(expect.any(String));
    expect(metadata.alternates?.canonical).toBe('http://localhost:3000/services');
    expect(metadata.openGraph).toMatchObject({ title: 'Services | Junk Removal', url: 'http://localhost:3000/services' });
  });

  it('lists every service with a page as a linked card, one h1 and h2 card names', async () => {
    const markup = await render();
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).toContain('<h1 id="services-index-heading">Services</h1>');
    expect(markup).toMatch(/<h2 class="text-h3[^"]*"><a[^>]*href="\/services\/fixture-cleanouts"[^>]*>Fixture cleanouts<\/a><\/h2>/);
    expect(markup).toMatch(/<a[^>]*href="\/services\/fixture-hauling"[^>]*>Fixture hauling<\/a>/);
    expect(markup).toContain('Fixture description.');
    expect(markup).toContain('id="closing-cta-heading"');
    expect(markup).not.toContain('data-placeholder');
  });

  it('shows a marked placeholder and links to no service without active services', async () => {
    data.services = [];
    const markup = await render();
    expect(markup).toContain('data-placeholder=""');
    expect(markup).toContain('No services are listed yet. Placeholder: the owner adds them.');
    expect(markup).not.toContain('/services/');
    expect(markup).toContain('id="closing-cta-heading"');
  });
});
