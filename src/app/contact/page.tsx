import type { Metadata } from 'next';
import { ContactDetails } from '@/components/contact/contact-details';
import { MapPanel } from '@/components/contact/map-panel';
import { Container } from '@/components/container';
import { QuotePanel } from '@/components/home/quote-panel';
import { Section } from '@/components/section';
import { getBusinessProfile } from '@/lib/business-profile';
import { pageMetadata } from '@/lib/seo';
import { getServicePages } from '@/lib/services';

// Contact: the business phone, email, address and hours from the cached
// BusinessProfile, a map that loads only on request, and the quote form. Static with hourly ISR; nothing here reads the request.

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description: 'Contact us about a junk removal job: call, email or send the quote form for a free quote.',
  path: '/contact',
});

/**
 * Layout (DESIGN.md "Layout": the quote form takes a fixed 24rem column on the
 * right from 1024px, as in the hero; on phones it follows the heading, where
 * the quote button that leads here expects it). The form panel's cell spans
 * both rows and the details row takes the free space (grid-rows-[auto_1fr]).
 */
export default async function ContactPage() {
  const [contact, services] = await Promise.all([getBusinessProfile(), getServicePages()]);
  const phone = contact?.phone ?? null;
  const address = contact?.address ?? null;

  return (
    <Section aria-labelledby="contact-heading" className="pt-xl lg:pt-3xl">
      <Container className="grid gap-xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <h1 id="contact-heading">Contact us</h1>
          <p className="mt-md max-w-[50ch]">Ask about a job or get a free quote.</p>
        </div>
        <QuotePanel
          phone={phone}
          services={services.map(({ slug, name }) => ({ slug, name }))}
          className="lg:col-start-2 lg:row-span-2 lg:row-start-1" />
        <div className="grid min-w-0 gap-xl lg:col-start-1 lg:row-start-2">
          <ContactDetails contact={contact} />
          {address ? <MapPanel address={address} /> : null}
        </div>
      </Container>
    </Section>
  );
}
