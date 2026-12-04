// Proves that rendering a public page never queries the database: the root
// layout and the pages read through Next's data cache (src/lib/cached-read.ts).
//
// Run after `npm run build` (CI does, after check:static). It works on a
// temporary copy of the build, so the real .next folder (and a dev server using
// it) is never touched:
// 1. Copies the build without its cached pages (the prerendered public pages,
//    the 404 page and Next's runtime page cache), keeping the data cache the
//    build filled (.next/cache/fetch-cache).
// 2. Starts `next start` on that copy with DATABASE_URL pointing at a closed
//    local port, so any query would fail.
// 3. Requests every public page, every prerendered service page and an
//    unknown URL. With no cached page, Next must render each one on demand
//    (asserted: x-nextjs-cache is MISS), running the layout and the page. Each
//    must succeed and match the prerendered HTML from the build (header, main,
//    footer), so the data came from the cache. An unknown service slug must
//    then get the same 404 page.
// 4. Sends POSTs to a page and to an unknown URL: they must be answered without
//    an error.
// 5. Asserts the unknown service slug left nothing in Next's route cache (no
//    404 stored per requested path; see check-static-routes.mjs).
// Any database error in the server output fails the check.
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { FILE_ROUTES, PUBLIC_ROUTES, servicePageRoutes } from './public-routes.mjs';

const ROOT = process.cwd();
const BUILD = path.join(ROOT, '.next');
const UNKNOWN_URL = '/layout-cache-check-unknown-page';
const UNKNOWN_SERVICE_URL = '/services/layout-cache-check-unknown-service';
const STARTUP_TIMEOUT_MS = 30_000;

if (!existsSync(path.join(BUILD, 'prerender-manifest.json'))) {
  console.error('check-layout-cache: no production build in .next. Run `npm run build` first.');
  process.exit(1);
}
const SERVICE_ROUTES = servicePageRoutes(JSON.parse(readFileSync(path.join(BUILD, 'prerender-manifest.json'), 'utf8')));
const ROUTES = [...PUBLIC_ROUTES, ...SERVICE_ROUTES];

/** Every file path under `dir` (relative), or [] if it does not exist. */
function filesUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).map(String);
}

/** A local TCP port with nothing listening on it (bound, then released). */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/** Prerendered seed files of a route inside .next/server/app ("/" is "index"). */
function seedBase(route) {
  return route === '/' ? 'index' : route.slice(1);
}

/** The <header>, <main> and <footer> elements of a page: the parts the layout and page render from data. */
function regions(html) {
  return ['header', 'main', 'footer'].map((tag) => {
    const match = html.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`));
    return match ? match[0] : null;
  });
}

const failures = [];
const work = mkdtempSync(path.join(tmpdir(), 'layout-cache-check-'));
let server;
let log = '';

try {
  // 1. A copy of the build without cached pages.
  const skip = new Set([
    path.join(BUILD, 'dev'), // a running `next dev` writes here
    path.join(BUILD, 'cache', 'turbopack'),
    path.join(BUILD, 'server', 'route-cache'), // pages `next start` cached at runtime
  ]);
  cpSync(BUILD, path.join(work, '.next'), { recursive: true, filter: (source) => !skip.has(source) });
  const expected = {};
  for (const route of [...ROUTES, '/_not-found']) {
    const base = path.join(work, '.next', 'server', 'app', seedBase(route));
    expected[route] = readFileSync(`${base}.html`, 'utf8');
    for (const suffix of ['.html', '.rsc', '.meta', '.segments']) rmSync(`${base}${suffix}`, { recursive: true, force: true });
  }
  // Generated files (robots.txt, sitemap.xml, the OG image): body and headers.
  const expectedFiles = {};
  for (const route of FILE_ROUTES) {
    const base = path.join(work, '.next', 'server', 'app', seedBase(route));
    expectedFiles[route] = readFileSync(`${base}.body`);
    for (const suffix of ['.body', '.meta']) rmSync(`${base}${suffix}`, { force: true });
  }
  for (const file of ['package.json', 'next.config.js']) cpSync(path.join(ROOT, file), path.join(work, file));
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(work, 'node_modules'), 'dir');
  // public/ ships with a deployment; the Open Graph image reads public/brand/lockup-light.svg at request time.
  cpSync(path.join(ROOT, 'public'), path.join(work, 'public'), { recursive: true });

  // 2. Start it with the database unreachable.
  const [port, deadDbPort] = await Promise.all([freePort(), freePort()]);
  server = spawn(path.join(ROOT, 'node_modules', '.bin', 'next'), ['start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: work,
    detached: true, // own process group, so the whole server tree is stopped at the end
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      DATABASE_URL: `postgresql://layout-cache-check:unused@127.0.0.1:${deadDbPort}/unreachable`,
    },
  });
  server.stdout.on('data', (chunk) => (log += chunk));
  server.stderr.on('data', (chunk) => (log += chunk));

  const base = `http://127.0.0.1:${port}`;
  const started = Date.now();
  for (;;) {
    if (server.exitCode !== null) throw new Error(`next start exited with code ${server.exitCode}`);
    if (Date.now() - started > STARTUP_TIMEOUT_MS) throw new Error('next start did not answer within 30s');
    try {
      await fetch(`${base}/api/leads`); // a route handler: renders no page
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  // 3. Pages rendered on demand. The unknown service slug comes last: with
  //    dynamicParams = false it is not rendered at all but answered with the
  //    shared 404 entry the unknown URL just created (a HIT is expected).
  const pageRequests = [
    ...ROUTES.map((route) => ({ url: route, status: 200, expected: expected[route], mustRender: true })),
    { url: UNKNOWN_URL, status: 404, expected: expected['/_not-found'], mustRender: true },
    { url: UNKNOWN_SERVICE_URL, status: 404, expected: expected['/_not-found'], mustRender: false },
  ];
  for (const { url, status, expected: prerendered, mustRender } of pageRequests) {
    const response = await fetch(base + url);
    const html = await response.text();
    const cache = response.headers.get('x-nextjs-cache');
    if (response.status !== status) {
      failures.push(`GET ${url} answered ${response.status}, expected ${status}`);
      continue;
    }
    if (mustRender && cache !== 'MISS') {
      failures.push(`GET ${url} was not rendered on demand (x-nextjs-cache: ${cache}); the check no longer forces a render`);
    }
    const want = regions(prerendered);
    const got = regions(html);
    ['header', 'main', 'footer'].forEach((tag, i) => {
      if (!want[i]) failures.push(`the prerendered ${url} has no <${tag}>`);
      else if (got[i] !== want[i]) failures.push(`GET ${url}: the rendered <${tag}> differs from the prerendered one`);
    });
  }

  for (const route of FILE_ROUTES) {
    const response = await fetch(base + route);
    const body = Buffer.from(await response.arrayBuffer());
    if (response.status !== 200) failures.push(`GET ${route} answered ${response.status}, expected 200`);
    else if (response.headers.get('x-nextjs-cache') !== 'MISS') {
      failures.push(`GET ${route} was not rendered on demand (x-nextjs-cache: ${response.headers.get('x-nextjs-cache')})`);
    } else if (!body.equals(expectedFiles[route])) failures.push(`GET ${route}: the rendered file differs from the prerendered one`);
  }

  // 4. POSTs must not fail (a page answers 405; an unknown URL the 404 page).
  for (const url of ['/', UNKNOWN_URL]) {
    const response = await fetch(base + url, { method: 'POST', body: 'x=1' });
    if (response.status >= 500) failures.push(`POST ${url} answered ${response.status}`);
  }

  await new Promise((resolve) => setTimeout(resolve, 300)); // let the server flush its output (and any cache write)

  // 5. Nothing stored for the unknown service slug.
  const slug = path.basename(UNKNOWN_SERVICE_URL);
  const stored = filesUnder(path.join(work, '.next', 'server')).filter((file) => file.includes(slug));
  if (stored.length > 0) {
    failures.push(`GET ${UNKNOWN_SERVICE_URL} stored ${stored.length} file(s) for that path (e.g. ${stored[0]})`);
  }
  // Database errors only (a generic "error" match would trip on harmless Next
  // warnings). A build more than an hour old also trips this: its cached data
  // is stale, so Next refreshes it in the background. Rebuild and rerun.
  if (/ECONNREFUSED|PrismaClient\w*Error|DriverAdapterError/.test(log)) {
    failures.push('the server tried to reach the database (if the build is over an hour old, rebuild first):');
  }
} catch (error) {
  failures.push(error.message);
} finally {
  if (server && server.exitCode === null) {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // already stopped
    }
  }
  rmSync(work, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`check-layout-cache: ${failures.length} problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  if (log.trim()) console.error(`--- next start output ---\n${log.trim()}`);
  process.exit(1);
}

console.log(
  `check-layout-cache: with the database unreachable, ${ROUTES.join(', ')}, ${FILE_ROUTES.join(', ')} and the 404 page (an unknown URL and an ` +
    'unknown service slug) rendered on demand from the data cache (same header, main and footer as the build), ' +
    'POSTs were answered without errors, and the unknown service slug left nothing in the route cache.',
);
