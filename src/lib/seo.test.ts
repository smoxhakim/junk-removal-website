import { describe, expect, it, vi } from 'vitest';
import { serviceMetadata } from './service-metadata';
import { absoluteUrl, clipDescription, getSiteUrl, isIndexingAllowed, pageMetadata, robotsMetadata } from './seo';
import { buildSitemap, STATIC_PAGE_PATHS } from './sitemap-entries';

describe('getSiteUrl', () => {
  it('falls back to localhost when unset or blank', () => {
    expect(getSiteUrl({})).toBe('http://localhost:3000');
    expect(getSiteUrl({ SITE_URL: '  ' })).toBe('http://localhost:3000');
  });
  it('returns the origin without a path or trailing slash', () => {
    expect(getSiteUrl({ SITE_URL: 'https://www.example.com/' })).toBe('https://www.example.com');
    expect(getSiteUrl({ SITE_URL: 'https://www.example.com/some/path?x=1' })).toBe('https://www.example.com');
  });
  it('ignores an unusable value and says so', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getSiteUrl({ SITE_URL: 'not a url' })).toBe('http://localhost:3000');
    expect(getSiteUrl({ SITE_URL: 'ftp://example.com' })).toBe('http://localhost:3000');
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
  it('builds absolute URLs', () => {
    expect(absoluteUrl('/', 'https://www.example.com')).toBe('https://www.example.com/');
    expect(absoluteUrl('/contact', 'https://www.example.com')).toBe('https://www.example.com/contact');
  });
});

describe('the indexing flag', () => {
  it('is off unless SEO_ALLOW_INDEXING is exactly "true"', () => {
    expect(isIndexingAllowed({})).toBe(false);
    for (const value of ['', 'false', '1', 'TRUE', 'yes', ' true']) expect(isIndexingAllowed({ SEO_ALLOW_INDEXING: value })).toBe(false);
    expect(isIndexingAllowed({ SEO_ALLOW_INDEXING: 'true' })).toBe(true);
  });
  it('sends noindex, nofollow when off and index, follow when on', () => {
    expect(robotsMetadata(false)).toEqual({ index: false, follow: false });
    expect(robotsMetadata(true)).toEqual({ index: true, follow: true });
  });
});

describe('pageMetadata', () => {
  it('sets title, description, canonical, Open Graph and Twitter', () => {
    const meta = pageMetadata({ title: 'Contact', description: 'Fixture description.', path: '/contact' });
    expect(meta.title).toBe('Contact');
    expect(meta.description).toBe('Fixture description.');
    expect(meta.alternates?.canonical).toBe('http://localhost:3000/contact');
    expect(meta.openGraph).toMatchObject({ title: 'Contact | Junk Removal', description: 'Fixture description.', url: 'http://localhost:3000/contact', type: 'website' });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', title: 'Contact | Junk Removal' });
  });
  it('uses the same absolute URL for the canonical link and og:url', () => {
    for (const path of ['/', '/contact', '/services/fixture-a']) {
      const meta = pageMetadata({ title: 'x', description: 'd', path });
      expect(meta.alternates?.canonical).toBe(meta.openGraph?.url);
    }
  });
  it('uses an absolute title as it is', () => {
    const meta = pageMetadata({ title: 'x', absoluteTitle: 'Fixture title', description: 'd', path: '/' });
    expect(meta.title).toEqual({ absolute: 'Fixture title' });
    expect(meta.openGraph).toMatchObject({ title: 'Fixture title' });
  });
});

describe('clipDescription', () => {
  it('leaves a short text and cuts a long one at a word with an ellipsis', () => {
    expect(clipDescription('  Short   text. ')).toBe('Short text.');
    const clipped = clipDescription(`${'word '.repeat(60)}end`);
    expect(clipped.length).toBeLessThanOrEqual(160);
    expect(clipped.endsWith('word…')).toBe(true);
  });
});

describe('serviceMetadata', () => {
  const base = { slug: 'fixture-service', name: 'Fixture service', shortDescription: 'Fixture short description.', metaTitle: null, metaDescription: null };
  it('builds title and description from the name and short description', () => {
    const meta = serviceMetadata(base);
    expect(meta.title).toBe('Fixture service');
    expect(meta.description).toBe('Fixture service: Fixture short description.');
    expect(meta.alternates?.canonical).toBe('http://localhost:3000/services/fixture-service');
  });
  it('uses metaTitle and metaDescription when set', () => {
    const meta = serviceMetadata({ ...base, metaTitle: 'Fixture meta title', metaDescription: 'Fixture meta description.' });
    expect(meta.title).toEqual({ absolute: 'Fixture meta title' });
    expect(meta.description).toBe('Fixture meta description.');
  });
  it('still has a description without a short description', () => {
    expect(serviceMetadata({ ...base, shortDescription: null }).description).toBe('Fixture service from Junk Removal. Get a free quote.');
  });
});

describe('buildSitemap', () => {
  it('lists the public pages and the given service pages, and nothing under /dev or /api', () => {
    const urls = buildSitemap(['fixture-a', 'fixture-b'], 'https://www.example.com').map((entry) => entry.url);
    expect(urls).toEqual([
      'https://www.example.com/',
      'https://www.example.com/services',
      'https://www.example.com/service-areas',
      'https://www.example.com/contact',
      'https://www.example.com/services/fixture-a',
      'https://www.example.com/services/fixture-b',
    ]);
    expect(urls.some((url) => /\/(dev|api)(\/|$)/.test(url))).toBe(false);
  });
  it('lists only the public pages when no service is active', () => {
    expect(buildSitemap([], 'https://www.example.com')).toHaveLength(STATIC_PAGE_PATHS.length);
  });
});
