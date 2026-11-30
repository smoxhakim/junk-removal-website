import 'dotenv/config';
import { afterAll, describe, expect, it } from 'vitest';
import { findBusinessProfile } from '@/lib/business-profile';
import { SEED_BUSINESS_PROFILE_ID } from '../../prisma/seed-data';
import { canWriteToDatabase } from './local-db';

// Reads the business profile through Prisma against the real local database,
// with no row and with one, without changing the data: everything happens in a
// single transaction that is always rolled back. CI and production builds have
// no row; the local dev database usually holds the seed row.

const FIXTURE_ID = '00000000-0000-4000-8000-00000000f1f1';

async function db() {
  return (await import('@/lib/prisma')).prisma;
}

class Rollback extends Error {}

describe.skipIf(!canWriteToDatabase())('business profile (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('reads null with no row and the mapped contact with one, then rolls back', async () => {
    const prisma = await db();
    const seedExisted = (await prisma.businessProfile.count({ where: { id: SEED_BUSINESS_PROFILE_ID } })) === 1;

    await expect(
      prisma.$transaction(async (tx) => {
        // Other test files write BusinessProfile rows in parallel; block them until rollback.
        await tx.$executeRaw`LOCK TABLE "BusinessProfile" IN EXCLUSIVE MODE`;
        await tx.businessProfile.deleteMany();
        expect(await findBusinessProfile(tx)).toBeNull();

        await tx.businessProfile.create({
          data: {
            id: FIXTURE_ID,
            name: 'Fixture Hauling',
            phone: '617-555-0199',
            email: 'fixture@example.com',
            address: '1 Fixture Way',
            city: 'Boston',
            state: 'MA',
            zip: '02108',
            hours: { mon: { open: '08:00', close: '17:00' }, tue: { open: '08:00', close: '17:00' } },
          },
        });
        expect(await findBusinessProfile(tx)).toEqual({
          name: 'Fixture Hauling',
          phone: { display: '617-555-0199', href: 'tel:+16175550199' },
          email: 'fixture@example.com',
          address: { street: '1 Fixture Way', locality: 'Boston, MA 02108' },
          hours: [{ days: 'Mon–Tue', hours: '8:00 AM – 5:00 PM' }],
        });

        throw new Rollback();
      }),
    ).rejects.toBeInstanceOf(Rollback);

    expect(await prisma.businessProfile.count({ where: { id: FIXTURE_ID } })).toBe(0);
    expect(await prisma.businessProfile.count({ where: { id: SEED_BUSINESS_PROFILE_ID } })).toBe(seedExisted ? 1 : 0);
  });
});
