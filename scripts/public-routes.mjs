// Public pages that must stay prerendered (static / ISR) and render without the
// database. Shared by check-static-routes.mjs and check-layout-cache.mjs: add
// each new public route here.
export const PUBLIC_ROUTES = ['/', '/service-areas', '/contact'];
