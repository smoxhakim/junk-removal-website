// Development-only seed. Run explicitly with `npm run db:seed` (-> `prisma db seed`,
// configured in prisma.config.ts). It is not part of build, vercel-build or CI,
// and Prisma 7 never runs it automatically.
//
// Upserts ONE fictional BusinessProfile (prisma/seed-data.ts) into a LOCAL
// database. The guard (prisma/seed-guard.ts) runs before any connection is made,
// and the seed connects with exactly the fields the guard validated. Re-running
// resets the seed row to these values; the seed refuses if the database already
// holds any other BusinessProfile (real data, or a tunnel to another database).
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { SEED_BUSINESS_PROFILE_ID, seedBusinessProfile } from './seed-data';
import { checkSeedEnvironment } from './seed-guard';

async function main(): Promise<number> {
  const check = checkSeedEnvironment(process.env);
  if (!check.ok) {
    console.error(`db:seed refused: ${check.reason}`);
    return 1;
  }

  const prisma = new PrismaClient({
    // Validated fields only (never the raw URL); fail fast if the database is down.
    adapter: new PrismaPg({ ...check.connection, connectionTimeoutMillis: 5000 }),
  });
  try {
    const otherProfiles = await prisma.businessProfile.count({
      where: { id: { not: SEED_BUSINESS_PROFILE_ID } },
    });
    if (otherProfiles > 0) {
      console.error(
        `db:seed refused: this database already has ${otherProfiles} BusinessProfile row(s) besides the seed row, ` +
          'so it may hold real business data (or 127.0.0.1 may be a tunnel to another database). Nothing was written.',
      );
      return 1;
    }

    const row = await prisma.businessProfile.upsert({
      where: { id: SEED_BUSINESS_PROFILE_ID },
      create: { id: SEED_BUSINESS_PROFILE_ID, ...seedBusinessProfile },
      update: seedBusinessProfile,
    });
    console.log(`db:seed: upserted fictional BusinessProfile "${row.name}" (${row.id}) on ${check.host}.`);
    return 0;
  } finally {
    // A failed disconnect must not hide the upsert's own error.
    await prisma.$disconnect().catch((error: unknown) => console.error('db:seed: disconnect failed:', error));
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error('db:seed failed:', error);
    process.exitCode = 1;
  },
);
