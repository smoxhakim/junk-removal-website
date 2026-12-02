import Link from 'next/link';
import { Container } from '@/components/container';
import { Reveal } from '@/components/reveal';
import { Section } from '@/components/section';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import { QUOTE_HREF, type BusinessContact } from '@/lib/site';

/** The closing band: one more way to ask for a quote or call, on a white band between hairlines. */
export function ClosingCta({ phone }: { phone: BusinessContact['phone'] }) {
  return (
    <Section band data-track-location="closing_cta" aria-labelledby="closing-cta-heading" className="border-t border-hairline bg-surface">
      <Container>
        <Reveal>
          <h2 id="closing-cta-heading">Have something that needs to go?</h2>
          <p className="mt-md max-w-[50ch]">
            Tell us what it is and where it is, and get a free quote online{phone?.href ? ' or by phone' : ''}.
          </p>
          <div className="mt-lg flex flex-wrap gap-sm">
            <Button asChild>
              <Link href={QUOTE_HREF}>Get a free quote</Link>
            </Button>
            <CallButton phone={phone} />
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
