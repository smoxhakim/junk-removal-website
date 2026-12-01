import { Container } from '@/components/container';
import { Reveal } from '@/components/reveal';
import { HomeSection } from './home-section';

// Plain sentences, no promise the owner has not confirmed (no times, prices or
// photo quotes). A phone call is offered only when a dialable number exists.
export function howItWorksSteps(canCall: boolean) {
  return [
    canCall ? 'Tell us what needs to go, with the quote form or a phone call.' : 'Tell us what needs to go, with the quote form.',
    'We reply with a quote.',
    'The crew loads it up and hauls it away.',
  ];
}

/** DESIGN.md: plain-sentence "How it works" in three numbered steps; the numbers are brick marks. */
export function HowItWorks({ canCall }: { canCall: boolean }) {
  return (
    <HomeSection aria-labelledby="how-it-works-heading">
      <Container>
        <Reveal>
          <h2 id="how-it-works-heading">How it works</h2>
          <ol className="mt-lg grid gap-lg md:grid-cols-3">
            {howItWorksSteps(canCall).map((step, index) => (
              <li key={step} className="flex gap-md">
                <span aria-hidden="true" className="font-display text-h2 tabular-nums leading-none text-accent">
                  {index + 1}
                </span>
                <p className="max-w-[36ch]">{step}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </HomeSection>
  );
}
