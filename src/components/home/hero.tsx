import Link from 'next/link';
import { BrickBackground } from '@/components/brick-background';
import { Container } from '@/components/container';
import { PhotoSlot } from '@/components/photo-slot';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import type { OwnerPhoto } from '@/lib/home-content';
import { QUOTE_HREF, type BusinessContact, type TrustFacts as TrustFactsData } from '@/lib/site';
import type { QuoteFormService } from '@/components/quote/quote-form';
import { QuotePanel } from './quote-panel';
import { TrustFacts } from './trust-facts';

export const HERO_HEADING = 'Junk removal across Greater Boston';
/** Mentions calling only when a dialable number (and so a Call button) exists. */
export function heroText(canCall: boolean) {
  return canCall
    ? 'Tell us what needs to go and get a free quote, online or by phone.'
    : 'Tell us what needs to go and get a free quote online.';
}

type HeroProps = {
  contact: BusinessContact | null;
  facts: TrustFactsData;
  photo: OwnerPhoto | null;
  /** Services for the quote form's list. */
  services: readonly QuoteFormService[];
};

/**
 * DESIGN.md "Layout": on phones the headline, paragraph, Get a free quote,
 * Call, the 4:3 hero photo and the trust facts, in that order. From 1024px the
 * same column sits on the left (photo 3:2) and the quote form panel takes a
 * fixed 24rem column on the right, in the first screen. On phones the buttons
 * lead to the form on /contact.
 *
 * On the brick texture, never revealed or animated: the headline (or the
 * owner's hero photo) is the LCP element. The photo slot keeps its aspect
 * ratio before the image loads, so nothing shifts.
 */
export function Hero({ contact, facts, photo, services }: HeroProps) {
  const phone = contact?.phone ?? null;
  return (
    <BrickBackground as="section" data-track-location="hero" aria-labelledby="hero-heading" className="pb-2xl pt-xl lg:py-3xl">
      <Container className="grid gap-xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="min-w-0">
          <h1 id="hero-heading">{HERO_HEADING}</h1>
          <p className="mt-md max-w-[42ch]">{heroText(Boolean(phone?.href))}</p>
          <div className="mt-lg flex flex-wrap gap-sm">
            <Button asChild>
              <Link href={QUOTE_HREF}>Get a free quote</Link>
            </Button>
            <CallButton phone={phone} />
          </div>
          {photo ? (
            <PhotoSlot
              ratio="hero"
              src={photo.src}
              alt={photo.alt}
              // Full column on phones; the left column (content width minus the 24rem panel) from 1024px.
              sizes="(min-width: 1024px) 728px, 100vw"
              preload
              className="mt-xl"
            />
          ) : (
            <PhotoSlot ratio="hero" hint="Crew or truck photo" className="mt-xl" />
          )}
          <TrustFacts facts={facts} className="mt-xl" />
        </div>
        <QuotePanel phone={phone} services={services} className="hidden lg:block" />
      </Container>
    </BrickBackground>
  );
}
