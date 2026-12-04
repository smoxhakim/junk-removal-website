// Detects the fictional dev/demo business data (prisma/seed-data.ts,
// content/demo.json). While the stored BusinessProfile still looks like this,
// the app never allows indexing, whatever SEO_ALLOW_INDEXING says
// (src/lib/indexing.ts). Database-free, so scripts and tests can use it too.

export type DemoCheckFields = { phone?: string | null; email?: string | null; address?: string | null };

/** NANP numbers 555-0100..555-0199 are reserved for fiction: "617-555-0142", "(617) 555-0142", "555-0142". */
export function isDemoPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  return /^(?:\d{3})?55501\d\d$/.test(digits);
}

/** example.com, .org and .net (RFC 2606), and their subdomains. */
export function isDemoEmail(email: string | null | undefined): boolean {
  const domain = email?.trim().toLowerCase().split('@').pop();
  return !!domain && /(?:^|\.)example\.(?:com|org|net)$/.test(domain);
}

/** The seed's "123 Placeholder Street": any street line with the word "placeholder". */
export function isDemoAddress(address: string | null | undefined): boolean {
  return !!address && /\bplaceholder\b/i.test(address);
}

/** True when any of the phone, email or address is one of the fictional demo values. */
export function isDemoBusiness({ phone, email, address }: DemoCheckFields): boolean {
  return isDemoPhone(phone) || isDemoEmail(email) || isDemoAddress(address);
}
