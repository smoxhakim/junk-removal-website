import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma CLI config (migrate, studio, generate).
//
// Migrations must use a DIRECT (unpooled) connection. Neon's Vercel integration
// provides DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct); locally both
// can point at the same database, so we fall back to DATABASE_URL.
//
// `prisma generate` does not need a database, so the URL is optional here
// (CI can generate the client without secrets). Migrate commands fail loudly
// if neither variable is set.
const migrationUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Development-only, local-only seed: run explicitly with `npm run db:seed`.
    // Prisma 7 never runs it on its own (not on migrate dev/reset/deploy), and
    // prisma/seed-guard.ts refuses non-local hosts, production and CI.
    seed: 'tsx prisma/seed.ts',
  },
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
});
