import type { LeadSource, PrismaClient } from '@/generated/prisma/client';
import type { LeadInput } from '@/lib/validations/lead';

// Stores a validated quote request as a QuoteRequest row (status "new").

type LeadWriter = {
  service: Pick<PrismaClient['service'], 'findFirst'>;
  serviceArea: Pick<PrismaClient['serviceArea'], 'findFirst'>;
  quoteRequest: Pick<PrismaClient['quoteRequest'], 'create'>;
};

/**
 * The lead's `source`, from the utm_* values the form passed on (the landing
 * page's query string). Without utm values the visit counts as "direct" (the
 * schema default): the site cannot tell an organic search visit from a typed
 * URL without them, and GA4 (Task 12) reports channels in full.
 * - utm_medium cpc / ppc / paid* / display → "ads"
 * - utm_source gbp / google_business / gmb (or utm_medium gbp) → "gbp"
 * - utm_medium direct_mail / mail / postcard / flyer / print → "direct_mail"
 * - utm_medium referral → "referral"
 * - utm_medium organic → "organic"
 * - anything else → "direct"
 */
export function leadSource(utm: Pick<LeadInput, 'utm_source' | 'utm_medium'>): LeadSource {
  const medium = utm.utm_medium?.toLowerCase() ?? '';
  const source = utm.utm_source?.toLowerCase() ?? '';
  if (['gbp', 'google_business', 'google_business_profile', 'gmb'].includes(source) || medium === 'gbp') return 'gbp';
  if (['cpc', 'ppc', 'display', 'paid'].includes(medium) || medium.startsWith('paid')) return 'ads';
  if (['direct_mail', 'mail', 'postcard', 'flyer', 'print'].includes(medium)) return 'direct_mail';
  if (medium === 'referral') return 'referral';
  if (medium === 'organic') return 'organic';
  return 'direct';
}

async function enrich<T>(what: string, lookup: () => Promise<T | null>): Promise<T | null> {
  try {
    return await lookup();
  } catch (error) {
    console.error(`[leads] ${what} lookup failed; lead stored without it: ${error instanceof Error ? error.name : 'unknown error'}`);
    return null;
  }
}

export type StoredLead = {
  id: string;
  createdAt: Date;
  serviceName: string | null;
  townName: string | null;
};

export async function storeLead(db: LeadWriter, input: LeadInput): Promise<StoredLead> {
  const zip5 = input.zip.slice(0, 5);
  // Lookups only enrich the lead: when one fails, the lead is stored without it.
  const [service, town] = await Promise.all([
    input.service
      ? enrich('service', () =>
          db.service.findFirst({ where: { slug: input.service, isActive: true }, select: { id: true, name: true } }),
        )
      : null,
    // An active town first; a listed but inactive town still tells the owner where the job is.
    enrich('town', () =>
      db.serviceArea.findFirst({
        where: { zipCodes: { has: zip5 } },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        select: { id: true, name: true, state: true },
      }),
    ),
  ]);
  if (input.service && !service) console.warn('[leads] submitted service is not an active service; stored without one');

  const row = await db.quoteRequest.create({
    data: {
      name: input.name,
      phone: input.phone,
      zip: input.zip,
      email: input.email ?? null,
      address: input.address ?? null,
      description: input.description ?? null,
      serviceId: service?.id ?? null,
      locationId: town?.id ?? null,
      status: 'new',
      source: leadSource(input),
      utmSource: input.utm_source ?? null,
      utmMedium: input.utm_medium ?? null,
      utmCampaign: input.utm_campaign ?? null,
      utmTerm: input.utm_term ?? null,
      utmContent: input.utm_content ?? null,
    },
    select: { id: true, createdAt: true },
  });

  return {
    id: row.id,
    createdAt: row.createdAt,
    serviceName: service?.name ?? null,
    townName: town ? `${town.name}, ${town.state}` : null,
  };
}
