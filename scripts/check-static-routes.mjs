// Fails when a public page stops being prerendered (static / ISR).
//
// Run after `npm run build` (CI does). The root layout reads the business
// profile at build time and revalidates hourly; one request-time API (cookies,
// headers, searchParams, an uncached fetch) in a shared layout would quietly
// turn every page into a per-request render. The build would still pass, so
// this reads the build's own prerender manifest instead.
//
// It also checks that the 404 page (/_not-found) stays prerendered, that
// /services/[slug] never renders on demand, and that the dev-only
// /dev/design-system is a 404 in production. Add each new public
// route to PUBLIC_ROUTES (scripts/public-routes.mjs).
import { readFileSync } from 'node:fs';
import { PUBLIC_ROUTES } from './public-routes.mjs';

const MANIFEST = '.next/prerender-manifest.json';

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
} catch (error) {
  console.error(`check-static-routes: cannot read ${MANIFEST}. Run \`npm run build\` first. (${error.message})`);
  process.exit(1);
}

const failures = [];
for (const route of PUBLIC_ROUTES) {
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

// Dynamic segments must not render on demand: an unknown slug is a prebuilt 404
// instead of a per-request render that runs the root layout's database reads.
// Task 5: if service pages adopt ISR for services added after a deploy
// (dynamicParams = true), change this check in the same change.
const NO_ON_DEMAND_ROUTES = ['/services/[slug]'];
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

console.log(
  `check-static-routes: ${PUBLIC_ROUTES.length} public routes prerendered with ISR (${PUBLIC_ROUTES.map(
    (route) => `${route} ${manifest.routes[route].initialRevalidateSeconds}s`,
  ).join(', ')}); /_not-found is a prerendered 404; ${NO_ON_DEMAND_ROUTES.join(', ')} never renders on demand; /dev/design-system is a 404.`,
);
