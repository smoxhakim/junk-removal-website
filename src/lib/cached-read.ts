import { cache } from 'react';
import { unstable_cache } from 'next/cache';

// Server-only. Every database read behind a public page goes through cachedRead,
// so rendering a page never queries the database directly:
// - Static pages are prerendered at build/ISR time, but some requests still
//   render on demand (a POST to a page, a revalidation). Without this, each of
//   them would run the root layout's queries.
// - unstable_cache stores the result in Next's data cache, which persists
//   between requests and serverless instances (and could outlive a build;
//   CACHE_KEY_PREFIX scopes entries to one build). The bundled Next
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

/**
 * Cached reads refresh hourly, the same period as the pages' ISR. Both are
 * stale-while-revalidate, so a database change can take up to about two
 * periods (~2 hours) to reach a page: a page regenerated after an hour may
 * still get the hour-old cached data while it refreshes in the background.
 * A redeploy starts fresh (see CACHE_KEY_PREFIX); Phase 4 admin saves call
 * revalidateTag. An instant rollback brings back that deployment's own (older)
 * entries until they refresh: call revalidateTag for the three tags after one.
 */
export const CONTENT_REVALIDATE_SECONDS = 3600;

/**
 * Bump when the shape of any cached result changes (the view types in
 * src/lib/site.ts). A second guard next to the per-build scope below.
 */
export const CONTENT_SCHEMA_VERSION = 'v3';

/**
 * Key prefix for every cached read: the schema version and the build's cache
 * scope (next.config.js `env.CONTENT_CACHE_SCOPE`, fixed at build time: the
 * Vercel deployment id, or a per-build value), so a build only ever reads
 * entries its own code wrote. 'unscoped' appears only outside a Next build
 * (unit tests). Self-hosted: old builds' entries stay in .next/cache/fetch-cache
 * until removed; clear that folder before a build to reclaim the space.
 */
export const CACHE_KEY_PREFIX = ['public-content', CONTENT_SCHEMA_VERSION, process.env.CONTENT_CACHE_SCOPE || 'unscoped'];

/**
 * Wraps an argument-free read in Next's data cache (revalidated hourly, tagged
 * for on-demand invalidation) and React's per-render cache. `key` must be
 * unique per read.
 */
export function cachedRead<T>(key: string, tag: CacheTag, read: () => Promise<T>): () => Promise<T> {
  return cache(unstable_cache(read, [...CACHE_KEY_PREFIX, key], { tags: [tag], revalidate: CONTENT_REVALIDATE_SECONDS }));
}

/**
 * A read taken once per build and kept for that deployment's life: no
 * revalidation period and no tag, so neither ISR nor revalidateTag refreshes
 * it. For facts the build itself fixes, such as which dynamic pages it
 * prerendered. The build fills the entry; at runtime it is only read (the
 * build-scoped key means a deployment never sees another build's entry). If
 * the data cache is cleared while a deployment runs, the next request reads
 * the database once more, so clear it only together with a redeploy.
 */
export function buildTimeRead<T>(key: string, read: () => Promise<T>): () => Promise<T> {
  return cache(unstable_cache(read, [...CACHE_KEY_PREFIX, key], { revalidate: false }));
}
