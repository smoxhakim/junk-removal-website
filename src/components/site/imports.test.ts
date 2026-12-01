import { afterEach, describe, expect, it, vi } from 'vitest';

// The site chrome and the page sections must not depend on the database client:
// client components may import their constants, and src/lib/prisma.ts throws
// without DATABASE_URL (and must never reach the browser bundle). Data reaches
// sections as props from the page. No Prisma mock on purpose.

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('site chrome imports', () => {
  it.each([
    './call-bar',
    './call-button',
    './site-header',
    './site-footer',
    './wordmark',
    '@/lib/site',
    '@/lib/home-content',
    '@/components/home/hero',
    '@/components/home/how-it-works',
    '@/components/home/services-overview',
    '@/components/home/service-area-summary',
    '@/components/home/crew',
    '@/components/home/closing-cta',
    '@/components/markdown',
    '@/components/services/service-hero',
    '@/components/services/service-sections',
    '@/lib/service-content',
  ])(
    '%s loads without a database client',
    async (path) => {
      vi.stubEnv('DATABASE_URL', '');
      vi.resetModules();
      await expect(import(path)).resolves.toBeDefined();
    },
  );
});
