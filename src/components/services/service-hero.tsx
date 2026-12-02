import Link from 'next/link';
import { Container } from '@/components/container';
import { PlaceholderNote } from '@/components/home/placeholder-note';
import { QuotePanel } from '@/components/home/quote-panel';
import type { QuoteFormService } from '@/components/quote/quote-form';
import { PhotoSlot } from '@/components/photo-slot';
import { Section } from '@/components/section';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import { COPY_PLACEHOLDER_TEXT } from '@/lib/home-content';
import { QUOTE_HREF, type BusinessContact, type ServicePage } from '@/lib/site';

type ServiceHeroProps = {
  service: Pick<ServicePage, 'slug' | 'name' | 'shortDescription' | 'heroImage'>;
  phone: BusinessContact['phone'];
  /** Services for the quote form's list; this page's service is preselected. */
  services: readonly QuoteFormService[];
};

/**
 * The top of a service page, laid out like the homepage hero (DESIGN.md
 * "Layout"): on phones the name, the short description, Get a free quote,
 * Call and the 4:3 photo; from 1024px the same column on the left (photo 3:2)
 * and the quote form panel (this service preselected) in a fixed 24rem column
 * on the right. On phones the buttons lead to the form on /contact.
 *
 * Plain granite, no brick texture (DESIGN.md keeps it to the homepage hero and
 * "Where we work"). Never revealed or animated: the name (or the owner's
 * photo) is the LCP element.
 */
export function ServiceHero({ service, phone, services }: ServiceHeroProps) {
  return (
    <Section data-track-location="hero" aria-labelledby="service-heading" className="pt-xl lg:pt-3xl">
      <Container className="grid gap-xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="min-w-0">
          <h1 id="service-heading" className="[overflow-wrap:anywhere]">
            {service.name}
          </h1>
          <div className="mt-md max-w-[50ch] [overflow-wrap:anywhere]">
            {service.shortDescription ? (
              <p>{service.shortDescription}</p>
            ) : (
              <PlaceholderNote>Short description. {COPY_PLACEHOLDER_TEXT}</PlaceholderNote>
            )}
          </div>
          <div className="mt-lg flex flex-wrap gap-sm">
            <Button asChild>
              <Link href={QUOTE_HREF}>Get a free quote</Link>
            </Button>
            <CallButton phone={phone} />
          </div>
          {service.heroImage ? (
            <PhotoSlot
              ratio="hero"
              src={service.heroImage}
              alt={`${service.name} job photo`}
              // Full column on phones; the left column (content width minus the 24rem panel) from 1024px.
              sizes="(min-width: 1024px) 728px, 100vw"
              preload
              className="mt-xl"
            />
          ) : (
            <PhotoSlot ratio="hero" hint="Job photo" className="mt-xl" />
          )}
        </div>
        <QuotePanel phone={phone} services={services} defaultService={service.slug} className="hidden lg:block" />
      </Container>
    </Section>
  );
}
