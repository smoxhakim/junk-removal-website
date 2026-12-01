import Link from 'next/link';
import { Container } from '@/components/container';
import { Reveal } from '@/components/reveal';
import { Section } from '@/components/section';
import { Card } from '@/components/ui/card';
import { SERVICE_PAGES_LIVE, SERVICES_INDEX_HREF, type ServiceSummary } from '@/lib/site';

type ServicesOverviewProps = {
  services: ServiceSummary[];
  /** Service names link to their pages, with a link to /services below the cards. */
  linkToPages?: boolean;
  /** "Services" on the homepage, "Other services" on a service page. */
  heading?: string;
  headingId?: string;
};

/** Active services as cards (name + short description). Omitted when the list is empty. */
export function ServicesOverview({
  services,
  linkToPages = SERVICE_PAGES_LIVE,
  heading = 'Services',
  headingId = 'services-heading',
}: ServicesOverviewProps) {
  if (services.length === 0) return null;
  return (
    <Section aria-labelledby={headingId}>
      <Container>
        <Reveal>
          <h2 id={headingId}>{heading}</h2>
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
          {linkToPages ? (
            <p className="mt-lg">
              <Link href={SERVICES_INDEX_HREF} className="inline-flex min-h-touch items-center">
                See all services
              </Link>
            </p>
          ) : null}
        </Reveal>
      </Container>
    </Section>
  );
}
