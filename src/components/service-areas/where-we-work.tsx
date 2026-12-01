import Link from 'next/link';
import { BrickBackground } from '@/components/brick-background';
import { Container } from '@/components/container';
import { PlaceholderNote } from '@/components/home/placeholder-note';
import { PhoneText } from '@/components/site/phone-link';
import { QUOTE_HREF, type BusinessContact, type CountyGroup } from '@/lib/site';

/** Shown in place of the town list while no town is active. */
export const NO_TOWNS_TEXT = 'No towns are listed yet. Placeholder: the owner adds them.';

/** The heading of towns that have no county, when other towns do. */
export const OTHER_TOWNS_HEADING = 'Other towns';

/** "Boston, MA"; just the name when the row has no state. */
export function townLabel(town: { name: string; state: string | null }) {
  return town.state ? `${town.name}, ${town.state}` : town.name;
}

/** Mentions calling only when a dialable number (and so a Call link) exists. */
export function askLine(hasTowns: boolean, canCall: boolean) {
  const verb = canCall ? 'Call or ask us' : 'Ask us';
  return hasTowns ? `Don't see your town? ${verb} whether we serve it.` : `${verb} whether we serve your town.`;
}

type WhereWeWorkProps = { groups: CountyGroup[]; phone: BusinessContact['phone'] };

/**
 * /service-areas: the towns we serve as plain text (town pages are Phase 2),
 * grouped by county, on the brick texture (DESIGN.md "Background texture":
 * "Where we work" is one of the two places it belongs), then a line for
 * visitors whose town is not listed. Without towns it shows a marked
 * placeholder. Not revealed or animated: it is the top of the page.
 */
export function WhereWeWork({ groups, phone }: WhereWeWorkProps) {
  const hasTowns = groups.length > 0;
  const canCall = Boolean(phone?.href);
  // A single group of towns without a county needs no heading.
  const headed = groups.some((group) => group.county !== null);
  return (
    <BrickBackground as="section" aria-labelledby="service-areas-heading" className="pb-2xl pt-xl md:pb-3xl lg:pt-3xl">
      <Container>
        <h1 id="service-areas-heading">Where we work</h1>
        {hasTowns ? (
          <>
            <p className="mt-md max-w-[50ch]">{headed ? 'The towns we serve, by county.' : 'The towns we serve.'}</p>
            <div className="mt-xl grid gap-xl sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((group, index) => {
                const headingId = `county-heading-${index}`;
                return (
                  <div key={group.county ?? 'no-county'} className="min-w-0">
                    {headed ? (
                      <h2 id={headingId} className="text-h3 [overflow-wrap:anywhere]">
                        {group.county ?? OTHER_TOWNS_HEADING}
                      </h2>
                    ) : null}
                    <ul aria-labelledby={headed ? headingId : undefined} className={headed ? 'mt-sm' : undefined}>
                      {group.towns.map((town) => (
                        <li key={town.slug} className="py-xs font-semibold [overflow-wrap:anywhere]">
                          {townLabel(town)}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-md">
            <PlaceholderNote>{NO_TOWNS_TEXT}</PlaceholderNote>
          </div>
        )}

        <p className="mt-2xl max-w-[50ch]">{askLine(hasTowns, canCall)}</p>
        <div className="flex flex-wrap gap-x-lg">
          {phone?.href ? (
            <a href={phone.href} className="inline-flex min-h-touch items-center font-bold tabular-nums">
              <span>
                Call <PhoneText display={phone.display} />
              </span>
            </a>
          ) : null}
          <Link href={QUOTE_HREF} className="inline-flex min-h-touch items-center">
            Ask on the contact page
          </Link>
        </div>
      </Container>
    </BrickBackground>
  );
}
