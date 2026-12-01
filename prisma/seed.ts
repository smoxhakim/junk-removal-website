// Development-only seed. Run explicitly with `npm run db:seed` (-> `prisma db seed`,
// configured in prisma.config.ts). It is not part of build, vercel-build or CI,
// and Prisma 7 never runs it automatically.
//
// Upserts ONE fictional BusinessProfile, six services and a placeholder list of
// towns (prisma/seed-data.ts) into a LOCAL database, in one transaction
// (prisma/seed-database.ts). The guard (prisma/seed-guard.ts) runs before any
// connection is made, and the seed connects with exactly the fields the guard
// validated. Re-running resets the seed rows to these values; the seed refuses,
// writing nothing, if BusinessProfile, Service or ServiceArea already holds any
// other row (real data, or a tunnel to another database).
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedDatabase } from './seed-database';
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
    // Serializable: the refusal check and the writes see one consistent database.
    const result = await prisma.$transaction((tx) => seedDatabase(tx), { isolationLevel: 'Serializable', timeout: 20_000 });
    if (!result.ok) {
      console.error(`db:seed refused: ${result.reason}`);
      return 1;
    }
    console.log(
      `db:seed: upserted fictional BusinessProfile "${result.profileName}", ${result.services} services and ` +
        `${result.serviceAreas} placeholder service areas on ${check.host}.`,
    );
    return 0;
  } finally {
    // A failed disconnect must not hide the transaction's own error.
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
