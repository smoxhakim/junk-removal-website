import { afterEach, describe, expect, it, vi } from 'vitest';
import DesignSystemPage, { metadata } from './page';

// The loaders import src/lib/prisma.ts, which needs DATABASE_URL; the page under
// test never reaches them in production, and in development they return empty.
vi.mock('@/lib/business-profile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/business-profile')>()),
  getBusinessProfile: vi.fn(async () => null),
}));
vi.mock('@/lib/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/navigation')>()),
  getActiveServices: vi.fn(async () => []),
}));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('/dev/design-system', () => {
  it('is a 404 in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(DesignSystemPage()).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  });

  it('renders in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    await expect(DesignSystemPage()).resolves.toBeTruthy();
  });

  it('is never indexed', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
