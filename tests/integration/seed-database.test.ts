import 'dotenv/config';
import { afterAll, describe, expect, it } from 'vitest';
import {
  DRAFT_SERVICE_COPY,
  PLACEHOLDER_SERVICE_AREAS,
  SEED_BUSINESS_PROFILE_ID,
  SEED_SERVICES,
  type SeedServiceSlug,
} from '../../prisma/seed-data';
import { seedDatabase } from '../../prisma/seed-database';
import { canWriteToDatabase } from './local-db';

// Runs the dev seed's database work against the real local database, inside
// transactions that are always rolled back: the dev data is left as it was.

const FOREIGN_SERVICE_ID = '00000000-0000-4000-8000-00000000f2f2';
const SEED_SERVICE_IDS = SEED_SERVICES.map((service) => service.id);
const SEED_AREA_IDS = PLACEHOLDER_SERVICE_AREAS.map((area) => area.id);

async function db() {
  return (await import('@/lib/prisma')).prisma;
}

class Rollback extends Error {}

type Tx = Parameters<Parameters<Awaited<ReturnType<typeof db>>['$transaction']>[0]>[0];

/** Runs `body` on empty seed tables inside a transaction that is rolled back. */
async function inRolledBackTransaction(body: (tx: Tx) => Promise<void>) {
  const prisma = await db();
  await expect(
    prisma.$transaction(
      async (tx) => {
        // Other test files write these tables in parallel; block them until rollback.
        await tx.$executeRaw`LOCK TABLE "BusinessProfile", "Service", "ServiceArea" IN EXCLUSIVE MODE`;
        await tx.businessProfile.deleteMany();
        await tx.service.deleteMany();
        await tx.serviceArea.deleteMany();
        await body(tx);
        throw new Rollback();
      },
      { timeout: 20_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

describe.skipIf(!canWriteToDatabase())('dev seed (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('writes the profile, six services and eight active placeholder towns, and re-runs without duplicates', async () => {
    await inRolledBackTransaction(async (tx) => {
      for (let run = 0; run < 2; run++) {
        expect(await seedDatabase(tx)).toEqual({
          ok: true,
          profileName: 'Example Junk Removal',
          services: 6,
          serviceAreas: 8,
        });
        expect(await tx.businessProfile.count()).toBe(1);
        expect(await tx.service.count()).toBe(6);
        expect(await tx.serviceArea.count()).toBe(8);
      }

      const services = await tx.service.findMany({ where: { id: { in: SEED_SERVICE_IDS } } });
      expect(services).toHaveLength(6);
      for (const service of services) {
        const draft = DRAFT_SERVICE_COPY[service.slug as SeedServiceSlug];
        expect(service).toMatchObject({
          longDescription: draft.longDescription,
          processSteps: draft.processSteps,
          pricingGuidance: null,
          heroImage: null,
          isActive: true,
          metaTitle: null,
          metaDescription: null,
        });
      }
      const areas = await tx.serviceArea.findMany({ where: { id: { in: SEED_AREA_IDS } } });
      for (const area of areas) {
        expect(area).toMatchObject({
          state: 'MA',
          zipCodes: [],
          lat: null,
          lng: null,
          introContent: null,
          localProofPoints: null,
          geoShape: null,
          isActive: true,
        });
      }
    });
  });

  it('resets a seed row edited by hand', async () => {
    await inRolledBackTransaction(async (tx) => {
      await seedDatabase(tx);
      await tx.serviceArea.update({
        where: { id: SEED_AREA_IDS[0] },
        data: { zipCodes: ['02108'], introContent: 'edited', isActive: false },
      });
      await seedDatabase(tx);
      expect(await tx.serviceArea.findUniqueOrThrow({ where: { id: SEED_AREA_IDS[0] } })).toMatchObject({
        zipCodes: [],
        introContent: null,
        isActive: true,
      });
    });
  });

  it('refuses, writing nothing, when a table holds a row that is not a seed row', async () => {
    await inRolledBackTransaction(async (tx) => {
      await tx.service.create({
        data: {
          id: FOREIGN_SERVICE_ID,
          slug: 'fixture-real-service',
          name: 'Fixture real service',
          shortDescription: 'A row the seed did not write.',
          longDescription: '',
          processSteps: [],
        },
      });

      const result = await seedDatabase(tx);
      expect(result).toEqual({ ok: false, reason: expect.stringContaining('1 Service row(s) besides the seed rows') });
      expect(await tx.businessProfile.count({ where: { id: SEED_BUSINESS_PROFILE_ID } })).toBe(0);
      expect(await tx.service.count()).toBe(1);
      expect(await tx.serviceArea.count()).toBe(0);
    });
  });
});
