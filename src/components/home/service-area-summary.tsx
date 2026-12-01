import Link from 'next/link';
import { BrickBackground } from '@/components/brick-background';
import { Container } from '@/components/container';
import { Reveal } from '@/components/reveal';
import type { Town } from '@/lib/site';

/**
 * "Where we work" on the brick texture (DESIGN.md: towns named, not ZIP
 * codes), with a link to the service-areas page. Omitted when no town is active.
 */
export function ServiceAreaSummary({ towns }: { towns: Town[] }) {
  if (towns.length === 0) return null;
  return (
    <BrickBackground as="section" aria-labelledby="where-we-work-heading" className="py-2xl md:py-3xl">
      <Container>
        <Reveal>
          <h2 id="where-we-work-heading">Where we work</h2>
          <ul className="mt-lg grid grid-cols-2 gap-x-lg gap-y-sm sm:grid-cols-3 lg:grid-cols-4">
            {towns.map((town) => (
              <li key={town.slug} className="min-w-0 font-semibold [overflow-wrap:anywhere]">
                {town.name}
              </li>
            ))}
          </ul>
          <p className="mt-lg">
            <Link href="/service-areas" className="inline-flex min-h-touch items-center">
              See every town we serve
            </Link>
          </p>
        </Reveal>
      </Container>
    </BrickBackground>
  );
}
