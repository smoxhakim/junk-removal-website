import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServicePage } from './site';

// getServicePages joins two cached reads: the hourly list of active services
// and the build-time list of slugs that have a page. Here the data cache is a
// pass-through, except that the build-time entry returns what "the build" saw.
const state = vi.hoisted(() => ({ active: [] as unknown[], built: [] as string[] }));
vi.mock('next/cache', () => ({
  unstable_cache: (read: () => Promise<unknown>, keyParts: string[]) =>
    keyParts.includes('built-service-slugs') ? async () => state.built : read,
}));
vi.mock('@/lib/prisma', () => ({ prisma: { service: { findMany: async () => state.active } } }));

const row = (slug: string) => ({
  slug,
  name: `Fixture ${slug}`,
  shortDescription: 'Fixture.',
  longDescription: '',
  processSteps: [],
  pricingGuidance: null,
  heroImage: null,
});

beforeEach(() => {
  vi.resetModules();
});

async function load() {
  return import('./services');
}

describe('getServicePages', () => {
  it('is every active service that has a page in this build', async () => {
    state.active = [row('alpha'), row('beta')];
    state.built = ['alpha', 'beta'];
    const { getServicePages, getServicePage } = await load();
    expect((await getServicePages()).map((page: ServicePage) => page.slug)).toEqual(['alpha', 'beta']);
    expect((await getServicePage('beta'))?.name).toBe('Fixture beta');
  });

  it('leaves out a service activated after the build: it has no page (and so no link) until the next deploy', async () => {
    state.active = [row('alpha'), row('new-since-build')];
    state.built = ['alpha'];
    const { getServicePages, getServicePage, getServiceSummaries } = await load();
    expect((await getServicePages()).map((page: ServicePage) => page.slug)).toEqual(['alpha']);
    expect(await getServicePage('new-since-build')).toBeNull();
    expect((await getServiceSummaries()).map((summary) => summary.slug)).toEqual(['alpha']);
  });

  it('leaves out a built service that was switched off since', async () => {
    state.active = [row('beta')];
    state.built = ['alpha', 'beta'];
    const { getServicePages, getServicePage } = await load();
    expect((await getServicePages()).map((page: ServicePage) => page.slug)).toEqual(['beta']);
    expect(await getServicePage('alpha')).toBeNull();
  });

  it('is empty with no active service', async () => {
    state.active = [];
    state.built = [];
    const { getServicePages, getServiceSummaries } = await load();
    expect(await getServicePages()).toEqual([]);
    expect(await getServiceSummaries()).toEqual([]);
  });
});
