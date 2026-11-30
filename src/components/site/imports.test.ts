import { afterEach, describe, expect, it, vi } from 'vitest';

// The site chrome must not depend on the database client: client components
// may import its constants, and src/lib/prisma.ts throws without DATABASE_URL
// (and must never reach the browser bundle). No Prisma mock on purpose.

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('site chrome imports', () => {
  it.each(['./call-bar', './site-header', './site-footer', './wordmark', '@/lib/site'])(
    '%s loads without a database client',
    async (path) => {
      vi.stubEnv('DATABASE_URL', '');
      vi.resetModules();
      await expect(import(path)).resolves.toBeDefined();
    },
  );
});
