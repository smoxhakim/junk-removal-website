import { cache } from 'react';
import { unstable_cache } from 'next/cache';

// Server-only. Every database read behind a public page goes through cachedRead,
// so rendering a page never queries the database directly:
// - Static pages are prerendered at build/ISR time, but some requests still
//   render on demand (a POST to a page, a revalidation). Without this, each of
//   them would run the root layout's queries.
// - unstable_cache stores the result in Next's data cache, which persists
//   between requests, serverless instances and deployments. The bundled Next
//   16.4 docs recommend it for non-fetch data while Cache Components is off;
//   `use cache` needs `cacheComponents: true` (which forbids the `revalidate`
//   route exports scripts/check-static-routes.mjs relies on) and its default
//   in-memory store does not survive between serverless requests.
// - React's cache() on top shares one result between the layout and the page
//   within a render.
// Results are stored as JSON: return plain objects, arrays, strings and numbers
// only (no Date, Map or class instances).
// scripts/check-layout-cache.mjs proves that pages render with the database
// unreachable.

/**
 * Data-cache tags for public content. Admin saves (Phase 4) call
 * `revalidateTag(tag, 'max')` after changing the matching table.
 */
export const CACHE_TAGS = {
  businessProfile: 'business-profile',
  services: 'services',
  serviceAreas: 'service-areas',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/** Cached reads refresh at most hourly, the same period as the pages' ISR. */
export const CONTENT_REVALIDATE_SECONDS = 3600;

/**
 * Wraps an argument-free read in Next's data cache (revalidated hourly, tagged
 * for on-demand invalidation) and React's per-render cache. `key` must be
 * unique per read.
 */
export function cachedRead<T>(key: string, tag: CacheTag, read: () => Promise<T>): () => Promise<T> {
  return cache(unstable_cache(read, ['public-content', key], { tags: [tag], revalidate: CONTENT_REVALIDATE_SECONDS }));
}
