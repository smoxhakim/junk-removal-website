import { afterEach, describe, expect, it, vi } from 'vitest';

// robots.txt, sitemap.xml and the layout's robots tag with the indexing flag
// off and on. Services come from a fixture; no database.
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/services', () => ({
  getServicePages: async () => [{ slug: 'fixture-a' }, { slug: 'fixture-b' }],
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('robots.txt', () => {
  it('disallows everything and lists no sitemap without SEO_ALLOW_INDEXING', async () => {
    const { default: robots } = await import('./robots');
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });

  it('allows the site but not /api or /dev, and names the sitemap, when indexing is on', async () => {
    vi.stubEnv('SEO_ALLOW_INDEXING', 'true');
    vi.stubEnv('SITE_URL', 'https://www.example.com');
    const { default: robots } = await import('./robots');
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/dev/'] },
      sitemap: 'https://www.example.com/sitemap.xml',
    });
  });
});

describe('sitemap.xml', () => {
  it('is empty without SEO_ALLOW_INDEXING', async () => {
    const { default: sitemap } = await import('./sitemap');
    expect(await sitemap()).toEqual([]);
  });

  it('lists the public pages and active service pages when indexing is on', async () => {
    vi.stubEnv('SEO_ALLOW_INDEXING', 'true');
    vi.stubEnv('SITE_URL', 'https://www.example.com');
    const { default: sitemap } = await import('./sitemap');
    expect((await sitemap()).map((entry) => entry.url)).toEqual([
      'https://www.example.com/',
      'https://www.example.com/services',
      'https://www.example.com/service-areas',
      'https://www.example.com/contact',
      'https://www.example.com/services/fixture-a',
      'https://www.example.com/services/fixture-b',
    ]);
  });
});

describe('root layout metadata', () => {
  const load = async () => {
    vi.doMock('@/components/site/call-bar', () => ({ CallBar: () => null }));
    vi.doMock('@/components/site/site-footer', () => ({ SiteFooter: () => null }));
    vi.doMock('@/components/site/site-header', () => ({ SiteHeader: () => null }));
    vi.doMock('@/lib/business-profile', () => ({ getBusinessProfile: async () => null }));
    vi.doMock('@/lib/navigation', () => ({ getActiveServices: async () => [] }));
    vi.doMock('./fonts', () => ({ bodyFont: { variable: '' }, displayFont: { variable: '' } }));
    return (await import('./layout')).metadata;
  };

  it('sends noindex, nofollow by default', async () => {
    expect((await load()).robots).toEqual({ index: false, follow: false });
  });

  it('sends index, follow only when SEO_ALLOW_INDEXING=true, with metadataBase from SITE_URL', async () => {
    vi.stubEnv('SEO_ALLOW_INDEXING', 'true');
    vi.stubEnv('SITE_URL', 'https://www.example.com');
    const metadata = await load();
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(String(metadata.metadataBase)).toBe('https://www.example.com/');
  });
});
