import 'dotenv/config';
import { afterAll, describe, expect, it } from 'vitest';
import { findProfileSnapshot } from '@/lib/business-profile';
import { findActiveTowns, findServiceAreas, groupByCounty } from '@/lib/service-areas';
import { findServicePages, toServiceSummary } from '@/lib/services';
import { NO_TRUST_FACTS } from '@/lib/site';
import { canWriteToDatabase } from './local-db';

// The homepage loaders' queries against the real local database, inside one
// transaction that is always rolled back (the dev data is left as it was).

async function db() {
  return (await import('@/lib/prisma')).prisma;
}

class Rollback extends Error {}

describe.skipIf(!canWriteToDatabase())('homepage data (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('lists only active services and towns, by name (towns also by county), and maps the trust facts', async () => {
    const prisma = await db();
    await expect(
      prisma.$transaction(
        async (tx) => {
          // Other test files write these tables in parallel; block them until rollback.
          await tx.$executeRaw`LOCK TABLE "BusinessProfile", "Service", "ServiceArea" IN EXCLUSIVE MODE`;
          await tx.businessProfile.deleteMany();
          await tx.service.deleteMany();
          await tx.serviceArea.deleteMany();

          expect(await findServicePages(tx)).toEqual([]);
          expect(await findActiveTowns(tx)).toEqual([]);
          expect(groupByCounty(await findServiceAreas(tx))).toEqual([]);
          expect((await findProfileSnapshot(tx)).facts).toEqual(NO_TRUST_FACTS);

          const service = (slug: string, name: string, isActive: boolean) => ({
            slug,
            name,
            shortDescription: `${name} description.`,
            longDescription: '',
            processSteps: [],
            isActive,
          });
          await tx.service.createMany({
            data: [
              service('fixture-zeta', 'Fixture zeta', true),
              service('fixture-alpha', 'Fixture alpha', true),
              service('fixture-hidden', 'Fixture hidden', false),
            ],
          });
          await tx.serviceArea.createMany({
            data: [
              { slug: 'fixture-town-b', name: 'Fixture Town B', state: 'MA', county: 'Fixture County', isActive: true },
              { slug: 'fixture-town-a', name: 'Fixture Town A', state: 'MA', county: 'Fixture County', isActive: true },
              { slug: 'fixture-town-c', name: 'Fixture Town C', state: 'NH', isActive: true },
              // isActive defaults to false: a town is listed only once switched on.
              { slug: 'fixture-town-off', name: 'Fixture Town Off', state: 'MA' },
            ],
          });
          await tx.businessProfile.create({
            data: {
              name: 'Fixture Hauling',
              phone: '617-555-0199',
              email: 'fixture@example.com',
              address: '1 Fixture Way',
              city: 'Boston',
              state: 'MA',
              zip: '02108',
              hours: {},
              licenseNumber: 'Fixture license 0000',
              yearsInBusiness: 3,
              paymentMethodsAccepted: ['Fixture card'],
            },
          });

          expect((await findServicePages(tx)).map(toServiceSummary)).toEqual([
            { slug: 'fixture-alpha', name: 'Fixture alpha', description: 'Fixture alpha description.' },
            { slug: 'fixture-zeta', name: 'Fixture zeta', description: 'Fixture zeta description.' },
          ]);
          expect(await findActiveTowns(tx)).toEqual([
            { slug: 'fixture-town-a', name: 'Fixture Town A' },
            { slug: 'fixture-town-b', name: 'Fixture Town B' },
            { slug: 'fixture-town-c', name: 'Fixture Town C' },
          ]);
          // /service-areas: active towns only, with state and county, grouped by county (no county last).
          expect(groupByCounty(await findServiceAreas(tx))).toEqual([
            {
              county: 'Fixture County',
              towns: [
                { slug: 'fixture-town-a', name: 'Fixture Town A', state: 'MA', county: 'Fixture County' },
                { slug: 'fixture-town-b', name: 'Fixture Town B', state: 'MA', county: 'Fixture County' },
              ],
            },
            { county: null, towns: [{ slug: 'fixture-town-c', name: 'Fixture Town C', state: 'NH', county: null }] },
          ]);
          expect((await findProfileSnapshot(tx)).facts).toEqual({
            license: 'Fixture license 0000',
            insurance: null,
            yearsInBusiness: 3,
            guarantees: [],
            paymentMethods: ['Fixture card'],
          });

          throw new Rollback();
        },
        { timeout: 20_000 },
      ),
    ).rejects.toBeInstanceOf(Rollback);
  });
});
