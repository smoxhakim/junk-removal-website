// Public pages that must stay prerendered (static / ISR) and render without the
// database. Shared by check-static-routes.mjs and check-layout-cache.mjs: add
// each new public route here.
export const PUBLIC_ROUTES = ['/', '/service-areas', '/contact', '/services'];

/** The dynamic service page route (src/app/services/[slug]/page.tsx). */
export const SERVICE_PAGE_ROUTE = '/services/[slug]';

/**
 * The /services/<slug> pages the build prerendered, one per active service at
 * build time. Empty when the Service table was empty at build (CI builds
 * against an unseeded database).
 */
export function servicePageRoutes(manifest) {
  return Object.keys(manifest.routes ?? {})
    .filter((route) => /^\/services\/[^/]+$/.test(route))
    .sort();
}
