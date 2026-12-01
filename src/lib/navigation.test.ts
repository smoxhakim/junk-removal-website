import { describe, expect, it, vi } from 'vitest';
import type { ServicePage } from './site';

// The menu reads the same cached list as the service pages; here that list is
// a fixture (fictional) and the data cache a pass-through.
const pages = vi.hoisted(() => ({ list: [] as ServicePage[], reads: 0 }));
vi.mock('@/lib/services', () => ({
  getServicePages: async () => {
    pages.reads += 1;
    return pages.list;
  },
}));

const { getActiveServices, toServiceLink } = await import('./navigation');
const { SERVICE_PAGES_LIVE } = await import('./site');

const page = (slug: string, name: string): ServicePage => ({
  slug,
  name,
  shortDescription: null,
  longDescription: null,
  processSteps: [],
  pricingGuidance: null,
  heroImage: null,
  metaTitle: null,
  metaDescription: null,
});

describe('service links', () => {
  it('link each service to its page', () => {
    expect(toServiceLink(page('fixture-cleanouts', 'Fixture cleanouts'))).toEqual({
      href: '/services/fixture-cleanouts',
      label: 'Fixture cleanouts',
    });
  });

  it('are live: every active service from the cached page list, in its order', async () => {
    expect(SERVICE_PAGES_LIVE).toBe(true);
    pages.list = [page('fixture-alpha', 'Fixture alpha'), page('fixture-zeta', 'Fixture zeta')];
    expect(await getActiveServices()).toEqual([
      { href: '/services/fixture-alpha', label: 'Fixture alpha' },
      { href: '/services/fixture-zeta', label: 'Fixture zeta' },
    ]);
    expect(pages.reads).toBe(1);
  });
});
