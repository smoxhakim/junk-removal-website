import Link from 'next/link';
import { Container } from '@/components/container';
import { Reveal } from '@/components/reveal';
import { Card } from '@/components/ui/card';
import { SERVICE_PAGES_LIVE, type ServiceSummary } from '@/lib/site';
import { HomeSection } from './home-section';

type ServicesOverviewProps = {
  services: ServiceSummary[];
  /** Service names link to their pages only once those pages exist (Task 5). */
  linkToPages?: boolean;
};

/** Active services as cards (name + short description). Omitted when no service is active. */
export function ServicesOverview({ services, linkToPages = SERVICE_PAGES_LIVE }: ServicesOverviewProps) {
  if (services.length === 0) return null;
  return (
    <HomeSection aria-labelledby="services-heading">
      <Container>
        <Reveal>
          <h2 id="services-heading">Services</h2>
          <ul className="mt-lg grid gap-md sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <li key={service.slug}>
                <Card className="h-full">
                  <h3 className="[overflow-wrap:anywhere]">
                    {linkToPages ? (
                      <Link href={`/services/${service.slug}`} className="inline-flex min-h-touch items-center">
                        {service.name}
                      </Link>
                    ) : (
                      service.name
                    )}
                  </h3>
                  {service.description ? (
                    <p className="mt-sm text-text-muted [overflow-wrap:anywhere]">{service.description}</p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </HomeSection>
  );
}
