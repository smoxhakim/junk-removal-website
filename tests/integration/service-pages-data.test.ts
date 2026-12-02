import 'dotenv/config';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { findServicePages } from '@/lib/services';
import { canWriteToDatabase } from './local-db';

// The service pages loader against the real local database, inside one
// transaction that is always rolled back (the dev data is left as it was).

async function db() {
  return (await import('@/lib/prisma')).prisma;
}

class Rollback extends Error {}

describe.skipIf(!canWriteToDatabase())('service pages data (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('reads only active services, by name, with their JSON steps, and drops what a page cannot show', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const prisma = await db();
    await expect(
      prisma.$transaction(
        async (tx) => {
          // Other test files write this table in parallel; block them until rollback.
          await tx.$executeRaw`LOCK TABLE "Service" IN EXCLUSIVE MODE`;
          await tx.service.deleteMany();
          expect(await findServicePages(tx)).toEqual([]);

          await tx.service.createMany({
            data: [
              {
                slug: 'fixture-zeta',
                name: 'Fixture zeta',
                shortDescription: 'Fixture zeta description.',
                longDescription: 'Fixture **zeta** long description.',
                processSteps: [
                  { title: 'Fixture step one', body: 'Fixture body one.' },
                  { title: 'Fixture step two', body: 'Fixture body two.' },
                ],
                pricingGuidance: 'Fixture pricing guidance.',
                heroImage: 'https://pub-fixture.r2.dev/zeta.jpg',
              },
              {
                slug: 'fixture-alpha',
                name: 'Fixture alpha',
                shortDescription: ' ',
                longDescription: '',
                processSteps: { not: 'a list' },
                heroImage: 'http://example.com/not-allowed.jpg',
              },
              {
                slug: 'fixture-off',
                name: 'Fixture off',
                shortDescription: 'Switched off.',
                longDescription: 'Switched off.',
                processSteps: [],
                isActive: false,
              },
            ],
          });

          expect(await findServicePages(tx)).toEqual([
            {
              slug: 'fixture-alpha',
              name: 'Fixture alpha',
              shortDescription: null,
              longDescription: null,
              processSteps: [],
              pricingGuidance: null,
              heroImage: null,
              metaTitle: null,
              metaDescription: null,
            },
            {
              slug: 'fixture-zeta',
              name: 'Fixture zeta',
              shortDescription: 'Fixture zeta description.',
              longDescription: 'Fixture **zeta** long description.',
              processSteps: [
                { title: 'Fixture step one', body: 'Fixture body one.' },
                { title: 'Fixture step two', body: 'Fixture body two.' },
              ],
              pricingGuidance: 'Fixture pricing guidance.',
              heroImage: 'https://pub-fixture.r2.dev/zeta.jpg',
              metaTitle: null,
              metaDescription: null,
            },
          ]);
          expect(warn).toHaveBeenCalledWith(expect.stringContaining('processSteps of "fixture-alpha" omitted'));
          expect(warn).toHaveBeenCalledWith(expect.stringContaining('heroImage of "fixture-alpha" omitted'));

          throw new Rollback();
        },
        { timeout: 20_000 },
      ),
    ).rejects.toBeInstanceOf(Rollback);
    warn.mockRestore();
  });
});
