import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/container';
import { ClosingCta } from '@/components/home/closing-cta';
import { PlaceholderNote } from '@/components/home/placeholder-note';
import { Section } from '@/components/section';
import { Card } from '@/components/ui/card';
import { getBusinessProfile } from '@/lib/business-profile';
import { pageMetadata } from '@/lib/seo';
import { getServiceSummaries } from '@/lib/services';

// Every active service with a page, the parent of /services/[slug]. Static with
// hourly ISR, from the same cached list as the service pages and the menus.

export const metadata: Metadata = pageMetadata({
  title: 'Services',
  description: 'Every junk removal service we offer in Greater Boston, with what each covers and how a job goes.',
  path: '/services',
});

export default async function ServicesPage() {
  const [services, contact] = await Promise.all([getServiceSummaries(), getBusinessProfile()]);

  return (
    <>
      <Section aria-labelledby="services-index-heading" className="pt-xl lg:pt-3xl">
        <Container>
          <h1 id="services-index-heading">Services</h1>
          {services.length > 0 ? (
            <>
              <p className="mt-md max-w-[50ch]">Pick a service to see what it covers and how a job goes.</p>
              <ul className="mt-xl grid gap-md sm:grid-cols-2 lg:grid-cols-3">
                {services.map((service) => (
                  <li key={service.slug}>
                    <Card className="h-full">
                      <h2 className="text-h3 [overflow-wrap:anywhere]">
                        <Link href={`/services/${service.slug}`} className="inline-flex min-h-touch items-center">
                          {service.name}
                        </Link>
                      </h2>
                      {service.description ? (
                        <p className="mt-sm text-text-muted [overflow-wrap:anywhere]">{service.description}</p>
                      ) : null}
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="mt-md">
              <PlaceholderNote>No services are listed yet. Placeholder: the owner adds them.</PlaceholderNote>
            </div>
          )}
        </Container>
      </Section>
      <ClosingCta phone={contact?.phone ?? null} />
    </>
  );
}
