import type { Metadata } from 'next';
import { ClosingCta } from '@/components/home/closing-cta';
import { Crew } from '@/components/home/crew';
import { Hero } from '@/components/home/hero';
import { HowItWorks } from '@/components/home/how-it-works';
import { ServiceAreaSummary } from '@/components/home/service-area-summary';
import { ServicesOverview } from '@/components/home/services-overview';
import { JsonLd } from '@/components/json-ld';
import { getBusinessProfile, getBusinessSchemaFacts, getTrustFacts } from '@/lib/business-profile';
import { HOME_CONTENT } from '@/lib/home-content';
import { getActiveTowns } from '@/lib/service-areas';
import { buildLocalBusinessJsonLd } from '@/lib/local-business-jsonld';
import { DEFAULT_DESCRIPTION, getSiteUrl, pageMetadata, SITE_NAME } from '@/lib/seo';
import { getServiceSummaries } from '@/lib/services';

// Homepage (roadmap Phase 1, task 4): hero with the quote form and trust
// facts, how it works, services, where we work, the crew and a closing call to
// action. Static with hourly ISR like every public page: all data comes from
// cached server-side reads (src/lib/cached-read.ts), never request-time APIs.

export const metadata: Metadata = pageMetadata({
  title: SITE_NAME,
  absoluteTitle: `${SITE_NAME} | Greater Boston`,
  description: DEFAULT_DESCRIPTION,
  path: '/',
});

export default async function HomePage() {
  const [contact, schemaFacts, facts, services, towns] = await Promise.all([
    getBusinessProfile(),
    getBusinessSchemaFacts(),
    getTrustFacts(),
    getServiceSummaries(),
    getActiveTowns(),
  ]);

  // Null (nothing rendered) when there is no BusinessProfile row.
  const jsonLd = buildLocalBusinessJsonLd(schemaFacts, towns, getSiteUrl());

  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <Hero
        contact={contact}
        facts={facts}
        photo={HOME_CONTENT.heroPhoto}
        services={services.map(({ slug, name }) => ({ slug, name }))}
      />
      <HowItWorks canCall={Boolean(contact?.phone?.href)} />
      <ServicesOverview services={services} />
      <ServiceAreaSummary towns={towns} />
      <Crew crewIntro={HOME_CONTENT.crewIntro} crewPhotos={HOME_CONTENT.crewPhotos} />
      <ClosingCta phone={contact?.phone ?? null} />
    </>
  );
}
