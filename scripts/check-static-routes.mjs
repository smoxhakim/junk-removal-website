// Fails when a public page stops being prerendered (static / ISR).
//
// Run after `npm run build` (CI does). The root layout reads the business
// profile at build time and revalidates hourly; one request-time API (cookies,
// headers, searchParams, an uncached fetch) in a shared layout would quietly
// turn every page into a per-request render. The build would still pass, so
// this reads the build's own prerender manifest instead.
//
// It also checks that every /services/<slug> page the build found is
// prerendered with ISR, that the 404 page (/_not-found) stays prerendered,
// that /services/[slug] never renders an unknown slug on demand, and that the
// dev-only /dev/design-system is a 404 in production. Add each new public
// route to PUBLIC_ROUTES (scripts/public-routes.mjs).
import { readFileSync } from 'node:fs';
import { FILE_ROUTES, PUBLIC_ROUTES, SERVICE_PAGE_ROUTE, servicePageRoutes } from './public-routes.mjs';

const MANIFEST = '.next/prerender-manifest.json';

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
} catch (error) {
  console.error(`check-static-routes: cannot read ${MANIFEST}. Run \`npm run build\` first. (${error.message})`);
  process.exit(1);
}

const failures = [];
const serviceRoutes = servicePageRoutes(manifest);
for (const route of [...PUBLIC_ROUTES, ...FILE_ROUTES, ...serviceRoutes]) {
  const entry = manifest.routes?.[route];
  if (!entry) {
    failures.push(`${route} is not prerendered (it renders on every request)`);
    continue;
  }
  const revalidate = entry.initialRevalidateSeconds;
  if (!(typeof revalidate === 'number' && revalidate > 0)) {
    failures.push(`${route} is prerendered without a revalidate period (got ${JSON.stringify(revalidate)})`);
  }
}

// The 404 page answers every unmatched URL (most bot traffic): it must stay a
// prerendered 404 too, or every unknown URL would run the layout's database reads.
const notFound = manifest.routes?.['/_not-found'];
if (!notFound) failures.push('/_not-found is not prerendered (every unknown URL would render on demand)');
else {
  if (notFound.initialStatus !== 404) failures.push(`/_not-found is prerendered with status ${notFound.initialStatus}, expected 404`);
  if (!(typeof notFound.initialRevalidateSeconds === 'number' && notFound.initialRevalidateSeconds > 0)) {
    failures.push('/_not-found is prerendered without a revalidate period');
  }
}

// Service pages: only the slugs prerendered at build time exist (dynamicParams
// = false, fallback false). An unknown slug is the prebuilt 404, not a render:
// with dynamicParams = true, Next renders and stores a 404 for every requested
// slug (measured in Task 5: 7 files, about 50 KB, per path in
// .next/server/route-cache). check-layout-cache.mjs asserts nothing is stored.
const NO_ON_DEMAND_ROUTES = [SERVICE_PAGE_ROUTE];
for (const route of NO_ON_DEMAND_ROUTES) {
  const entry = manifest.dynamicRoutes?.[route];
  if (!entry) failures.push(`${route} renders on every request (no generateStaticParams)`);
  else if (entry.fallback !== false) failures.push(`${route} renders unknown slugs on demand (fallback ${JSON.stringify(entry.fallback)})`);
}

// The development preview must never be served in production: its prerendered
// output is the 404 page. (Next writes the status into the route's .meta file.)
const DEV_PREVIEW_META = '.next/server/app/dev/design-system.meta';
try {
  const status = JSON.parse(readFileSync(DEV_PREVIEW_META, 'utf8')).status;
  if (status !== 404) failures.push(`/dev/design-system is prerendered with status ${status}, expected 404`);
} catch (error) {
  failures.push(`cannot read ${DEV_PREVIEW_META} to confirm /dev/design-system is a 404 (${error.message})`);
}

if (failures.length > 0) {
  console.error(`check-static-routes: ${failures.length} problem(s) with prerendered routes:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

const serviceNote =
  serviceRoutes.length > 0
    ? `${serviceRoutes.length} service pages prerendered with ISR (${serviceRoutes.join(', ')})`
    : 'no service pages (the Service table had no active row at build time)';
console.log(
  `check-static-routes: ${PUBLIC_ROUTES.length} public routes prerendered with ISR (${PUBLIC_ROUTES.map(
    (route) => `${route} ${manifest.routes[route].initialRevalidateSeconds}s`,
  ).join(', ')}); ${serviceNote}; /_not-found is a prerendered 404; ${NO_ON_DEMAND_ROUTES.join(', ')} never renders an unknown slug on demand; /dev/design-system is a 404.`,
);
