import { Container } from '@/components/container';
import { Section } from '@/components/section';

// Homepage — hero, services overview, service-area summary, trust signals, CTA.
// See ARCHITECTURE.md roadmap Phase 1 step 4. Until then the page carries only
// its h1 (DESIGN.md's plain-words headline).

export default function HomePage() {
  // TODO: fetch active Services + ServiceAreas from Prisma for overview sections
  // TODO: render LocalBusiness JSON-LD (roadmap Phase 1 step 11)
  return (
    <Section>
      <Container>
        <h1>Junk removal across Greater Boston</h1>
        {/* TODO: <Hero /> with primary CTA (call + quote form) */}
        {/* TODO: <ServicesOverview services={services} /> */}
        {/* TODO: <ServiceAreaSummary areas={areas} /> */}
        {/* TODO: <TrustSignals /> licensed/insured, years in business, reviews snippet */}
        {/* TODO: <QuoteFormSection /> */}
      </Container>
    </Section>
  );
}
