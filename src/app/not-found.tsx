import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/container';
import { Section } from '@/components/section';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import { getBusinessProfile } from '@/lib/business-profile';
import { QUOTE_HREF, SERVICES_INDEX_HREF } from '@/lib/site';

// The 404 page. Next answers it with status 404 and noindex, prerendered like
// every public page (scripts/check-static-routes.mjs). It renders inside the
// root layout, so the header, footer and call bar are there too.
export const metadata: Metadata = { title: 'Page not found' };

const LINKS = [
  { href: '/', label: 'Home' },
  { href: SERVICES_INDEX_HREF, label: 'Services' },
  { href: '/service-areas', label: 'Where we work' },
  { href: '/contact', label: 'Contact' },
];

export default async function NotFound() {
  const phone = (await getBusinessProfile())?.phone ?? null;
  return (
    <Section data-track-location="not_found" aria-labelledby="not-found-heading" className="pt-xl lg:pt-3xl">
      <Container>
        <p className="text-label text-text-muted">Error 404</p>
        <h1 id="not-found-heading" className="mt-xs">
          We can’t find that page
        </h1>
        <p className="mt-md max-w-[50ch]">
          The link may be out of date or the address mistyped. Try one of these pages, or ask us for a quote.
        </p>
        <nav aria-label="Popular pages" className="mt-lg">
          <ul className="flex flex-wrap gap-x-lg gap-y-xs">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-touch items-center">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-lg flex flex-wrap gap-sm">
          <Button asChild>
            <Link href={QUOTE_HREF}>Get a free quote</Link>
          </Button>
          <CallButton phone={phone} />
        </div>
      </Container>
    </Section>
  );
}
