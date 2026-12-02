import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

/** Public pages that are always listed; /dev and /api never are. */
export const STATIC_PAGE_PATHS = ['/', '/services', '/service-areas', '/contact'] as const;

/**
 * The sitemap entries: the public pages and one entry per active service page
 * (the slugs of getServicePages). No lastModified: nothing records when a page
 * last changed, so none is invented.
 */
export function buildSitemap(serviceSlugs: readonly string[], siteUrl?: string): MetadataRoute.Sitemap {
  return [
    ...STATIC_PAGE_PATHS.map((path) => ({ url: absoluteUrl(path, siteUrl) })),
    ...serviceSlugs.map((slug) => ({ url: absoluteUrl(`/services/${slug}`, siteUrl) })),
  ];
}
