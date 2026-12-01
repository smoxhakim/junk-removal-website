import type { PrismaClient } from '@/generated/prisma/client';
import { CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import type { Town } from '@/lib/site';

// Server-only loader for the towns the business serves (active ServiceArea
// rows). Phase 1 lists them by name only; town pages arrive in Phase 2.

type ServiceAreaReader = { serviceArea: Pick<PrismaClient['serviceArea'], 'findMany'> };

/** Active towns by name; a row with a blank name is skipped. */
export async function findActiveTowns(db: ServiceAreaReader): Promise<Town[]> {
  const rows = await db.serviceArea.findMany({
    where: { isActive: true },
    select: { slug: true, name: true },
    orderBy: [{ name: 'asc' }, { slug: 'asc' }],
  });
  return rows.flatMap((row) => {
    const name = row.name.trim();
    if (!name) {
      console.warn(`[service-areas] town "${row.slug}" omitted: blank name`);
      return [];
    }
    return [{ slug: row.slug, name }];
  });
}

/** Cached (data cache, hourly, tag "service-areas"). */
export const getActiveTowns = cachedRead('active-towns', CACHE_TAGS.serviceAreas, () => findActiveTowns(prisma));
