import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { BusinessContact } from '@/lib/site';

const data = vi.hoisted(() => ({ contact: null as BusinessContact | null }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/business-profile', () => ({ getBusinessProfile: async () => data.contact }));

const { default: NotFound, metadata } = await import('./not-found');

const render = async () => renderToStaticMarkup(await NotFound());

describe('the 404 page', () => {
  it('has a title of its own (the layout template adds the site name)', () => {
    expect(metadata.title).toBe('Page not found');
  });

  it('has one h1, links to the main pages and a quote action', async () => {
    data.contact = null;
    const markup = await render();
    expect(markup.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const href of ['/', '/services', '/service-areas', '/contact']) expect(markup).toContain(`href="${href}"`);
    expect(markup).toContain('Get a free quote');
    expect(markup).not.toContain('href="tel:');
  });

  it('offers the call button only with a dialable phone number', async () => {
    data.contact = { name: null, phone: { display: '617-555-0199', href: 'tel:+16175550199' }, email: null, address: null, hours: null };
    const markup = await render();
    expect(markup).toContain('href="tel:+16175550199"');
  });
});
