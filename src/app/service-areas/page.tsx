import type { Metadata } from 'next';
import { ClosingCta } from '@/components/home/closing-cta';
import { WhereWeWork } from '@/components/service-areas/where-we-work';
import { getBusinessProfile } from '@/lib/business-profile';
import { pageMetadata } from '@/lib/seo';
import { getServiceAreaGroups } from '@/lib/service-areas';

// "Where we work": every active town, grouped by county. Static with hourly
// ISR, from the cached service-area and business-profile reads. Towns are plain
// text; town pages arrive in Phase 2 (src/app/service-areas/[slug]/page.tsx).

export const metadata: Metadata = pageMetadata({
  title: 'Where we work',
  description: 'The towns we serve for junk removal in Greater Boston, listed by county.',
  path: '/service-areas',
});

export default async function ServiceAreasPage() {
  const [groups, contact] = await Promise.all([getServiceAreaGroups(), getBusinessProfile()]);
  const phone = contact?.phone ?? null;

  return (
    <>
      <WhereWeWork groups={groups} phone={phone} />
      <ClosingCta phone={phone} />
    </>
  );
}
