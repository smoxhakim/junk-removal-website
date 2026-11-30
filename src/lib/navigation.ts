import { cache } from 'react';
import type { PrismaClient } from '@/generated/prisma/client';
import { CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import { SERVICE_PAGES_LIVE, type NavItem } from '@/lib/site';

// Server-only loader for the "Services" menu. The static navigation lives in
// src/lib/site.ts.

type ServiceReader = { service: Pick<PrismaClient['service'], 'findMany'> };

/** Active services as menu links (the menu is hidden when the list is empty). */
export async function findActiveServices(db: ServiceReader): Promise<NavItem[]> {
  const rows = await db.service.findMany({
    where: { isActive: true },
    select: { slug: true, name: true },
    orderBy: { name: 'asc' },
  });
  return rows.map((row) => ({ href: `/services/${row.slug}`, label: row.name }));
}

const readActiveServices = cachedRead('nav-services', CACHE_TAGS.services, () => findActiveServices(prisma));

/**
 * Cached (data cache, hourly, tag "services"): shared by the layout and pages.
 * Returns no links (and reads nothing) until service pages exist: see
 * SERVICE_PAGES_LIVE.
 */
export const getActiveServices = cache(async (): Promise<NavItem[]> =>
  SERVICE_PAGES_LIVE ? readActiveServices() : [],
);
