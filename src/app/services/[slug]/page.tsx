import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ClosingCta } from '@/components/home/closing-cta';
import { ServiceAreaSummary } from '@/components/home/service-area-summary';
import { ServicesOverview } from '@/components/home/services-overview';
import { ServiceHero } from '@/components/services/service-hero';
import { ServiceAbout, ServiceItems, ServicePricing, ServiceProcess } from '@/components/services/service-sections';
import { getBusinessProfile } from '@/lib/business-profile';
import { getServiceItemLists } from '@/lib/service-content';
import { getActiveTowns } from '@/lib/service-areas';
import { getBuiltServiceSlugs, getServicePage, getServicePages, toServiceSummary } from '@/lib/services';

// Service pages (roadmap Phase 1, task 5): one page per active Service row,
// static with hourly ISR like every public page. All data comes from cached
// reads (src/lib/cached-read.ts), never request-time APIs.

interface Props {
  // Next.js 15+: route params are async.
  params: Promise<{ slug: string }>;
}

// Only the slugs prerendered at build time exist. An unknown slug is answered
// by the prebuilt 404 page without rendering, and nothing is stored per path.
// (dynamicParams = true would render and store a 404 for every requested
// slug: measured in Task 5.) The cost: a service activated after a deploy gets
// its page, and its links, at the next deploy; until the Phase 4 admin adds
// on-demand revalidation, redeploy after activating a service. Edits to an
// existing service, and deactivating one, still show within the cache period
// (README "Service pages"). scripts/check-static-routes.mjs asserts this.
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await getBuiltServiceSlugs()).map((slug) => ({ slug }));
}

// Only a basic title for now; descriptions, Open Graph and canonical URLs are task 9.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await getServicePage((await params).slug);
  return service ? { title: `${service.name} | Junk Removal` } : {};
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const [service, services, contact, towns] = await Promise.all([
    getServicePage(slug),
    getServicePages(),
    getBusinessProfile(),
    getActiveTowns(),
  ]);
  // A built page whose service was switched off since the build: a 404 at the next revalidation.
  if (!service) notFound();

  const others = services.filter((other) => other.slug !== service.slug).map(toServiceSummary);
  const phone = contact?.phone ?? null;

  // TODO (Phase 3): FAQ section + FAQPage schema; reviews and before/after photos.
  return (
    <>
      <ServiceHero
        service={service}
        phone={phone}
        services={services.map(({ slug: serviceSlug, name }) => ({ slug: serviceSlug, name }))}
      />
      <ServiceAbout longDescription={service.longDescription} />
      <ServiceProcess steps={service.processSteps} />
      <ServiceItems lists={getServiceItemLists(service.slug)} />
      <ServicePricing pricingGuidance={service.pricingGuidance} />
      <ServicesOverview services={others} heading="Other services" headingId="other-services-heading" />
      <ServiceAreaSummary towns={towns} />
      <ClosingCta phone={phone} />
    </>
  );
}
