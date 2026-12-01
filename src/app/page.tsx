import { ClosingCta } from '@/components/home/closing-cta';
import { Crew } from '@/components/home/crew';
import { Hero } from '@/components/home/hero';
import { HowItWorks } from '@/components/home/how-it-works';
import { ServiceAreaSummary } from '@/components/home/service-area-summary';
import { ServicesOverview } from '@/components/home/services-overview';
import { getBusinessProfile, getTrustFacts } from '@/lib/business-profile';
import { HOME_CONTENT } from '@/lib/home-content';
import { getActiveTowns } from '@/lib/service-areas';
import { getServiceSummaries } from '@/lib/services';

// Homepage (roadmap Phase 1, task 4): hero with the quote form and trust
// facts, how it works, services, where we work, the crew and a closing call to
// action. Static with hourly ISR like every public page: all data comes from
// cached server-side reads (src/lib/cached-read.ts), never request-time APIs.

export default async function HomePage() {
  const [contact, facts, services, towns] = await Promise.all([
    getBusinessProfile(),
    getTrustFacts(),
    getServiceSummaries(),
    getActiveTowns(),
  ]);

  // TODO (task 11): LocalBusiness JSON-LD.
  return (
    <>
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
