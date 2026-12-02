import { beforeEach, describe, expect, it, vi } from 'vitest';

// unstable_cache needs a running Next server; here it is replaced by a spy that
// records how each loader is cached and then calls the read directly.
const unstableCache = vi.hoisted(() =>
  vi.fn((read: () => Promise<unknown>, keyParts: string[], options: { tags?: string[]; revalidate: number | false }) => {
    void keyParts;
    void options;
    return read;
  }),
);
vi.mock('next/cache', () => ({ unstable_cache: unstableCache }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

// The scope is fixed at build time from next.config.js; vitest has no build, so
// expected keys come from the module's own prefix (whatever the shell sets).
let prefix: string[] = [];

beforeEach(async () => {
  vi.resetModules();
  unstableCache.mockClear();
  prefix = (await import('./cached-read')).CACHE_KEY_PREFIX;
  unstableCache.mockClear();
});

async function cachingOf(load: () => Promise<unknown>) {
  await load();
  return unstableCache.mock.calls.map(([, keyParts, options]) => ({ keyParts, ...options }));
}

describe('cachedRead', () => {
  it('caches a read hourly under its tag, with a key unique to the read', async () => {
    const { cachedRead, CONTENT_REVALIDATE_SECONDS } = await import('./cached-read');
    const read = vi.fn(async () => ({ value: 1 }));
    const get = cachedRead('fixture-read', 'services', read);

    expect(CONTENT_REVALIDATE_SECONDS).toBe(3600);
    expect(prefix.slice(0, 2)).toEqual(['public-content', 'v2']);
    expect(unstableCache).toHaveBeenCalledWith(read, [...prefix, 'fixture-read'], {
      tags: ['services'],
      revalidate: 3600,
    });
    expect(await get()).toEqual({ value: 1 });
  });
});

describe('buildTimeRead', () => {
  it('caches a read for the life of the deployment: no period, no tag', async () => {
    const { buildTimeRead } = await import('./cached-read');
    const read = vi.fn(async () => ['fixture']);
    const get = buildTimeRead('fixture-build-read', read);
    expect(unstableCache).toHaveBeenCalledWith(read, [...prefix, 'fixture-build-read'], { revalidate: false });
    expect(await get()).toEqual(['fixture']);
  });
});

describe('the layout loaders read through the data cache', () => {
  it('business profile: tag "business-profile", hourly', async () => {
    expect(await cachingOf(() => import('./business-profile'))).toEqual([
      { keyParts: [...prefix, 'business-profile'], tags: ['business-profile'], revalidate: 3600 },
    ]);
  });

  it('services menu: the service pages entries, none of its own', async () => {
    expect(await cachingOf(() => import('./navigation'))).toEqual([
      { keyParts: [...prefix, 'service-pages'], tags: ['services'], revalidate: 3600 },
      { keyParts: [...prefix, 'built-service-slugs'], revalidate: false },
    ]);
  });
});

describe('the homepage loaders read through the data cache', () => {
  it('trust facts: no cache entry of their own (they come from the business-profile snapshot)', async () => {
    expect(await cachingOf(() => import('./trust-facts'))).toEqual([]);
  });

  it('services: the active list (tag "services", hourly) and the slugs the build prerendered (never refreshed)', async () => {
    expect(await cachingOf(() => import('./services'))).toEqual([
      { keyParts: [...prefix, 'service-pages'], tags: ['services'], revalidate: 3600 },
      { keyParts: [...prefix, 'built-service-slugs'], revalidate: false },
    ]);
  });

  it('towns: the homepage list and the /service-areas county groups, both tag "service-areas", hourly', async () => {
    expect(await cachingOf(() => import('./service-areas'))).toEqual([
      { keyParts: [...prefix, 'active-towns'], tags: ['service-areas'], revalidate: 3600 },
      { keyParts: [...prefix, 'service-area-groups'], tags: ['service-areas'], revalidate: 3600 },
    ]);
  });
});
