import { beforeEach, describe, expect, it, vi } from 'vitest';

// unstable_cache needs a running Next server; here it is replaced by a spy that
// records how each loader is cached and then calls the read directly.
const unstableCache = vi.hoisted(() =>
  vi.fn((read: () => Promise<unknown>, keyParts: string[], options: { tags: string[]; revalidate: number }) => {
    void keyParts;
    void options;
    return read;
  }),
);
vi.mock('next/cache', () => ({ unstable_cache: unstableCache }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

beforeEach(() => {
  vi.resetModules();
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
    expect(unstableCache).toHaveBeenCalledWith(read, ['public-content', 'fixture-read'], {
      tags: ['services'],
      revalidate: 3600,
    });
    expect(await get()).toEqual({ value: 1 });
  });
});

describe('the layout loaders read through the data cache', () => {
  it('business profile: tag "business-profile", hourly', async () => {
    expect(await cachingOf(() => import('./business-profile'))).toEqual([
      { keyParts: ['public-content', 'business-profile'], tags: ['business-profile'], revalidate: 3600 },
    ]);
  });

  it('services menu: tag "services", hourly', async () => {
    expect(await cachingOf(() => import('./navigation'))).toEqual([
      { keyParts: ['public-content', 'nav-services'], tags: ['services'], revalidate: 3600 },
    ]);
  });
});
