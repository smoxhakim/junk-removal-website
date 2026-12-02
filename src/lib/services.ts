import { cache } from 'react';
import { z } from 'zod';
import type { PrismaClient } from '@/generated/prisma/client';
import { buildTimeRead, CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import type { ProcessStep, ServicePage, ServiceSummary } from '@/lib/site';

// Server-only loader for everything public that lists or shows services: the
// service pages, /services, the homepage services overview and the Services
// menus all read getServicePages, so a link never points at a service without
// a page (and the other way round). The owner's own words are never rewritten,
// only trimmed.

type ServiceReader = { service: Pick<PrismaClient['service'], 'findMany'> };

const processStepsSchema = z.array(
  z.object({
    title: z.string().trim().min(1),
    body: z.string().trim(),
  }),
);

/** The column's ordered { title, body } array; anything else counts as no steps and is logged. */
export function parseProcessSteps(slug: string, value: unknown): ProcessStep[] {
  const parsed = processStepsSchema.safeParse(value);
  if (!parsed.success) {
    console.warn(`[services] processSteps of "${slug}" omitted: not an array of { title, body }`);
    return [];
  }
  return parsed.data;
}

/**
 * Image hosts next/image may load (next.config.js images.remotePatterns: one
 * subdomain of r2.dev over https). Any other URL would make next/image throw
 * while rendering, so it is dropped and the photo placeholder shows instead.
 */
export function allowedHeroImage(slug: string, value: string | null): string | null {
  const url = value?.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && /^[a-z0-9-]+\.r2\.dev$/i.test(parsed.hostname)) return parsed.href;
  } catch {
    // fall through
  }
  console.warn(`[services] heroImage of "${slug}" omitted: not an https URL on an allowed image host`);
  return null;
}

const blankToNull = (value: string | null) => value?.trim() || null;

/** Active services by name, each ready for its page; a row with a blank name is skipped. */
export async function findServicePages(db: ServiceReader): Promise<ServicePage[]> {
  const rows = await db.service.findMany({
    where: { isActive: true },
    select: {
      slug: true,
      name: true,
      shortDescription: true,
      longDescription: true,
      processSteps: true,
      pricingGuidance: true,
      heroImage: true,
      metaTitle: true,
      metaDescription: true,
    },
    orderBy: [{ name: 'asc' }, { slug: 'asc' }],
  });
  return rows.flatMap((row) => {
    const name = row.name.trim();
    if (!name) {
      console.warn(`[services] service "${row.slug}" omitted: blank name`);
      return [];
    }
    return [
      {
        slug: row.slug,
        name,
        shortDescription: blankToNull(row.shortDescription),
        longDescription: blankToNull(row.longDescription),
        processSteps: parseProcessSteps(row.slug, row.processSteps),
        pricingGuidance: blankToNull(row.pricingGuidance),
        heroImage: allowedHeroImage(row.slug, row.heroImage),
        metaTitle: blankToNull(row.metaTitle),
        metaDescription: blankToNull(row.metaDescription),
      },
    ];
  });
}

/** Every active service, cached (data cache, hourly, tag "services"). */
const readActiveServices = cachedRead('service-pages', CACHE_TAGS.services, () => findServicePages(prisma));

/**
 * The slugs this deployment prerendered as /services/<slug>. The route has
 * dynamicParams = false (an unknown slug must not render or store a 404 per
 * path), so no other service page exists until the next deploy: a service
 * activated after the build needs a redeploy before it gets a page and links
 * (Phase 4 admin saves add on-demand revalidation). Read once during the build
 * (generateStaticParams) and never refreshed.
 */
export const getBuiltServiceSlugs = buildTimeRead('built-service-slugs', async () =>
  (await findServicePages(prisma)).map((service) => service.slug),
);

/**
 * Active services that have a page in this deployment, by name: what the
 * service pages render and every service link points to. Content edits and
 * deactivations reach it within the cache period (hourly, tag "services");
 * services activated after the build appear after the next deploy.
 */
export const getServicePages = cache(async (): Promise<ServicePage[]> => {
  const [active, built] = await Promise.all([readActiveServices(), getBuiltServiceSlugs()]);
  const hasPage = new Set(built);
  return active.filter((service) => hasPage.has(service.slug));
});

/** One service with a page, by slug, from the cached list (no query of its own), or null. */
export async function getServicePage(slug: string): Promise<ServicePage | null> {
  return (await getServicePages()).find((service) => service.slug === slug) ?? null;
}

export function toServiceSummary(service: ServicePage): ServiceSummary {
  return { slug: service.slug, name: service.name, description: service.shortDescription };
}

/** Name and short description of each active service (homepage, /services). */
export const getServiceSummaries = cache(async (): Promise<ServiceSummary[]> =>
  (await getServicePages()).map(toServiceSummary),
);
