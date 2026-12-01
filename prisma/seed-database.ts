// The development seed's database work (prisma/seed.ts runs it in one
// transaction after the environment guard). Kept separate so the DB integration
// test can run it inside a transaction that is rolled back.
//
// Refusal rule, the same for every table: if the table holds any row that is
// not one of the seed's fixed-id rows, it may hold real business data (or
// 127.0.0.1 may be a tunnel to another database), so nothing is written.
// Otherwise every seed row is upserted by its fixed id: re-running resets the
// seed rows to these values and never adds duplicates.
import { Prisma } from '../src/generated/prisma/client';
import {
  DRAFT_SERVICE_COPY,
  PLACEHOLDER_SERVICE_AREAS,
  SEED_BUSINESS_PROFILE_ID,
  SEED_SERVICES,
  seedBusinessProfile,
} from './seed-data';

export type SeedResult =
  | { ok: true; profileName: string; services: number; serviceAreas: number }
  | { ok: false; reason: string };

const SERVICE_IDS = SEED_SERVICES.map((service) => service.id);
const AREA_IDS = PLACEHOLDER_SERVICE_AREAS.map((area) => area.id);

export async function seedDatabase(tx: Prisma.TransactionClient): Promise<SeedResult> {
  // One at a time: a transaction runs on a single connection.
  const otherProfiles = await tx.businessProfile.count({ where: { id: { not: SEED_BUSINESS_PROFILE_ID } } });
  const otherServices = await tx.service.count({ where: { id: { notIn: SERVICE_IDS } } });
  const otherAreas = await tx.serviceArea.count({ where: { id: { notIn: AREA_IDS } } });
  const others = [
    [otherProfiles, 'BusinessProfile'],
    [otherServices, 'Service'],
    [otherAreas, 'ServiceArea'],
  ]
    .filter(([count]) => (count as number) > 0)
    .map(([count, table]) => `${count} ${table} row(s)`);
  if (others.length > 0) {
    return {
      ok: false,
      reason:
        `this database already has ${others.join(', ')} besides the seed rows, so it may hold real business data ` +
        '(or 127.0.0.1 may be a tunnel to another database). Nothing was written.',
    };
  }

  const profile = await tx.businessProfile.upsert({
    where: { id: SEED_BUSINESS_PROFILE_ID },
    create: { id: SEED_BUSINESS_PROFILE_ID, ...seedBusinessProfile },
    update: seedBusinessProfile,
  });

  // Every other column is set explicitly too, so a re-run also clears anything
  // added to a seed row by hand.
  for (const { id, ...service } of SEED_SERVICES) {
    const draft = DRAFT_SERVICE_COPY[service.slug];
    const values = {
      ...service,
      // Draft copy for the owner to review (see prisma/seed-data.ts).
      longDescription: draft.longDescription,
      processSteps: draft.processSteps,
      pricingGuidance: null,
      heroImage: null,
      isActive: true,
      metaTitle: null,
      metaDescription: null,
    };
    await tx.service.upsert({ where: { id }, create: { id, ...values }, update: values });
  }

  for (const { id, ...area } of PLACEHOLDER_SERVICE_AREAS) {
    const values = {
      ...area,
      zipCodes: [],
      lat: null,
      lng: null,
      heroImage: null,
      introContent: null,
      localProofPoints: Prisma.DbNull,
      geoShape: Prisma.DbNull,
      isActive: true,
      metaTitle: null,
      metaDescription: null,
    };
    await tx.serviceArea.upsert({ where: { id }, create: { id, ...values }, update: values });
  }

  return { ok: true, profileName: profile.name, services: SEED_SERVICES.length, serviceAreas: PLACEHOLDER_SERVICE_AREAS.length };
}
