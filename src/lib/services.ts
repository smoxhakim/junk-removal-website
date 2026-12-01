import type { PrismaClient } from '@/generated/prisma/client';
import { CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import type { ServiceSummary } from '@/lib/site';

// Server-only loader for the homepage services overview: active services with
// their name and short description (the owner's own words, never rewritten).

type ServiceReader = { service: Pick<PrismaClient['service'], 'findMany'> };

/** Active services by name; a row with a blank name is skipped, a blank description is null. */
export async function findServiceSummaries(db: ServiceReader): Promise<ServiceSummary[]> {
  const rows = await db.service.findMany({
    where: { isActive: true },
    select: { slug: true, name: true, shortDescription: true },
    orderBy: [{ name: 'asc' }, { slug: 'asc' }],
  });
  return rows.flatMap((row) => {
    const name = row.name.trim();
    if (!name) {
      console.warn(`[services] service "${row.slug}" omitted: blank name`);
      return [];
    }
    return [{ slug: row.slug, name, description: row.shortDescription.trim() || null }];
  });
}

/** Cached (data cache, hourly, tag "services"). */
export const getServiceSummaries = cachedRead('service-summaries', CACHE_TAGS.services, () =>
  findServiceSummaries(prisma),
);
