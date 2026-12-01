import type { PrismaClient } from '@/generated/prisma/client';
import { CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import type { AreaTown, CountyGroup, Town } from '@/lib/site';

// Server-only loader for the towns the business serves (active ServiceArea
// rows). Phase 1 lists them by name (homepage) or by county (/service-areas);
// town pages arrive in Phase 2.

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

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'en');

/**
 * Active towns with their state and county, for /service-areas. A row with a
 * blank name is skipped; a blank state or county is left out (never guessed).
 */
export async function findServiceAreas(db: ServiceAreaReader): Promise<AreaTown[]> {
  const rows = await db.serviceArea.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, state: true, county: true },
    orderBy: [{ name: 'asc' }, { slug: 'asc' }],
  });
  return rows.flatMap((row) => {
    const name = row.name.trim();
    if (!name) {
      console.warn(`[service-areas] town "${row.slug}" omitted: blank name`);
      return [];
    }
    const state = row.state.trim().toUpperCase() || null;
    if (!state) console.warn(`[service-areas] town "${row.slug}" shown without a state: blank`);
    return [{ slug: row.slug, name, state, county: row.county?.trim() || null }];
  });
}

/**
 * Groups towns by county, counties A to Z (the same county in two spellings of
 * letter case is one group) and the towns without a county last, towns A to Z
 * inside each group. Returns no groups for no towns.
 */
export function groupByCounty(towns: AreaTown[]): CountyGroup[] {
  const groups = new Map<string, CountyGroup>();
  for (const town of towns) {
    const key = town.county?.toLowerCase() ?? '';
    const group = groups.get(key) ?? { county: town.county, towns: [] };
    group.towns.push(town);
    groups.set(key, group);
  }
  const named = [...groups.values()].filter((group) => group.county !== null);
  const unnamed = [...groups.values()].filter((group) => group.county === null);
  return [...named.sort((a, b) => a.county!.localeCompare(b.county!, 'en')), ...unnamed].map((group) => ({
    county: group.county,
    towns: [...group.towns].sort(byName),
  }));
}

/** Cached (data cache, hourly, tag "service-areas"): the towns grouped by county. */
export const getServiceAreaGroups = cachedRead('service-area-groups', CACHE_TAGS.serviceAreas, async () =>
  groupByCounty(await findServiceAreas(prisma)),
);
