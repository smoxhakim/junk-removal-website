import { Container } from '@/components/container';
import { PlaceholderNote } from '@/components/home/placeholder-note';
import { Markdown } from '@/components/markdown';
import { Reveal } from '@/components/reveal';
import { Section } from '@/components/section';
import { COPY_PLACEHOLDER_TEXT, FACT_PLACEHOLDER_TEXT } from '@/lib/home-content';
import type { ServiceItemLists } from '@/lib/service-content';
import type { ProcessStep } from '@/lib/site';

// The body of a service page: plain sections on the granite ground, revealed
// on scroll. Owner copy that is missing shows a marked placeholder (CLAUDE.md
// "No fake data"), so every section keeps its place and the owner sees what
// is still to write.

/** The long description (owner Markdown, rendered as escaped elements). */
export function ServiceAbout({ longDescription }: { longDescription: string | null }) {
  return (
    <Section aria-labelledby="about-heading">
      <Container>
        <Reveal>
          <h2 id="about-heading">About this service</h2>
          <div className="mt-md">
            {longDescription ? (
              <Markdown source={longDescription} />
            ) : (
              <PlaceholderNote>Service description. {COPY_PLACEHOLDER_TEXT}</PlaceholderNote>
            )}
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}

// Static class strings (Tailwind only keeps classes it can find in the source).
const STEP_COLUMNS: Record<number, string> = {
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 lg:grid-cols-4',
};

/** The process as numbered steps; like the homepage "How it works", the numbers are brick marks. */
export function ServiceProcess({ steps }: { steps: ProcessStep[] }) {
  return (
    <Section aria-labelledby="process-heading">
      <Container>
        <Reveal>
          <h2 id="process-heading">How it works</h2>
          {steps.length > 0 ? (
            <ol className={`mt-lg grid gap-lg ${STEP_COLUMNS[steps.length] ?? 'md:grid-cols-2'}`}>
              {steps.map((step, index) => (
                <li key={index} className="flex min-w-0 gap-md">
                  <span aria-hidden="true" className="font-display text-h2 tabular-nums leading-none text-accent">
                    {index + 1}
                  </span>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h3>{step.title}</h3>
                    {step.body ? <p className="mt-xs max-w-[40ch]">{step.body}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-md">
              <PlaceholderNote>Process steps. {COPY_PLACEHOLDER_TEXT}</PlaceholderNote>
            </div>
          )}
        </Reveal>
      </Container>
    </Section>
  );
}

/**
 * DESIGN.md "Layout": what goes and what stays, owner-confirmed items only
 * (src/lib/service-content.ts). Until the owner supplies them, one marked
 * placeholder.
 */
export function ServiceItems({ lists }: { lists: ServiceItemLists | null }) {
  return (
    <Section aria-labelledby="items-heading">
      <Container>
        <Reveal>
          <h2 id="items-heading">What goes and what stays</h2>
          {lists ? (
            <div className="mt-lg grid gap-xl md:grid-cols-2">
              <ItemList id="items-goes-heading" title="What goes" items={lists.goes} />
              <ItemList id="items-stays-heading" title="What stays" items={lists.stays} />
            </div>
          ) : (
            <div className="mt-md">
              <PlaceholderNote>Items we take and items we leave for this service. {FACT_PLACEHOLDER_TEXT}</PlaceholderNote>
            </div>
          )}
        </Reveal>
      </Container>
    </Section>
  );
}

function ItemList({ id, title, items }: { id: string; title: string; items: readonly string[] }) {
  return (
    <div className="min-w-0">
      <h3 id={id}>{title}</h3>
      {items.length > 0 ? (
        <ul aria-labelledby={id} className="mt-sm list-disc space-y-xs pl-lg [overflow-wrap:anywhere]">
          {items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : (
        <div className="mt-sm">
          <PlaceholderNote>{FACT_PLACEHOLDER_TEXT}</PlaceholderNote>
        </div>
      )}
    </div>
  );
}

/**
 * Pricing guidance only from the owner (DESIGN.md: prices come from
 * owner-supplied data); until then the marked placeholder, never a price.
 */
export function ServicePricing({ pricingGuidance }: { pricingGuidance: string | null }) {
  return (
    <Section aria-labelledby="pricing-heading">
      <Container>
        <Reveal>
          <h2 id="pricing-heading">Pricing</h2>
          <div className="mt-md">
            {pricingGuidance ? (
              <Markdown source={pricingGuidance} />
            ) : (
              <PlaceholderNote>Pricing guidance for this service. {FACT_PLACEHOLDER_TEXT}</PlaceholderNote>
            )}
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
