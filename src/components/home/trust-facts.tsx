import { FACT_PLACEHOLDER_TEXT } from '@/lib/home-content';
import type { TrustFacts as TrustFactsData } from '@/lib/site';
import { cn } from '@/lib/utils';
import { PlaceholderNote } from './placeholder-note';

/**
 * The business facts a visitor checks before booking, straight from the
 * BusinessProfile row. A fact the owner has not supplied shows a marked
 * placeholder; nothing is invented or summarised into a claim
 * ("licensed and insured" appears only if the owner writes it).
 */
export function TrustFacts({ facts, className }: { facts: TrustFactsData; className?: string }) {
  const years = facts.yearsInBusiness;
  const items: { label: string; value: string | readonly string[] | null; numeric?: boolean }[] = [
    { label: 'License', value: facts.license },
    { label: 'Insurance', value: facts.insurance },
    { label: 'Years in business', value: years === null ? null : `${years} ${years === 1 ? 'year' : 'years'}`, numeric: true },
    // Lists stay lists: an owner entry may itself contain a comma.
    { label: 'Guarantees', value: facts.guarantees.length > 0 ? facts.guarantees : null },
    { label: 'Payment methods', value: facts.paymentMethods.length > 0 ? facts.paymentMethods : null },
  ];

  return (
    <section aria-labelledby="trust-facts-heading" className={className}>
      <h2 id="trust-facts-heading" className="text-h3">
        Before you book
      </h2>
      <dl className="mt-md grid gap-x-lg gap-y-md sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-label">{item.label}</dt>
            <dd className={cn('mt-xs [overflow-wrap:anywhere]', item.numeric && 'tabular-nums')}>
              {item.value === null ? (
                <PlaceholderNote>{FACT_PLACEHOLDER_TEXT}</PlaceholderNote>
              ) : Array.isArray(item.value) ? (
                <ul>
                  {item.value.map((entry) => (
                    <li key={entry}>{entry}</li>
                  ))}
                </ul>
              ) : (
                item.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
