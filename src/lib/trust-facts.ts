import type { BusinessProfile } from '@/generated/prisma/client';
import type { TrustFacts } from '@/lib/site';

// Maps the trust columns of the BusinessProfile row (read together with the
// contact columns in src/lib/business-profile.ts, so a page always shows one
// snapshot of the row). A missing or unusable fact is null/empty and the page
// shows a marked placeholder for it. Nothing here invents or rewords a value.

type TrustFields = Pick<
  BusinessProfile,
  'licenseNumber' | 'insuranceInfo' | 'yearsInBusiness' | 'guarantees' | 'paymentMethodsAccepted'
>;

function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Trimmed, without blanks or repeats, in the owner's order. */
function list(values: string[] | null | undefined): string[] {
  return [...new Set((values ?? []).map((value) => value.trim()).filter(Boolean))];
}

/** Maps the trust columns of a BusinessProfile row; each unusable fact is dropped. */
export function toTrustFacts(row: TrustFields): TrustFacts {
  let years = row.yearsInBusiness ?? null;
  // Over 150 is almost certainly a founding year typed into the wrong field.
  if (years !== null && !(Number.isInteger(years) && years >= 1 && years <= 150)) {
    console.warn(`[trust-facts] yearsInBusiness omitted: ${years} is not a number of years (1 to 150)`);
    years = null;
  }
  return {
    license: text(row.licenseNumber),
    insurance: text(row.insuranceInfo),
    yearsInBusiness: years,
    guarantees: list(row.guarantees),
    paymentMethods: list(row.paymentMethodsAccepted),
  };
}
