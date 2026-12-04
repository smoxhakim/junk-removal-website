import { cache } from 'react';
import { z } from 'zod';
import type { BusinessProfile, PrismaClient } from '@/generated/prisma/client';
import { CACHE_TAGS, cachedRead } from '@/lib/cached-read';
import { prisma } from '@/lib/prisma';
import {
  NO_TRUST_FACTS,
  type BusinessContact,
  type BusinessSchemaFacts,
  type HoursGroup,
  type OpeningHoursSpec,
  type TrustFacts,
} from '@/lib/site';
import { isDemoBusiness } from '@/lib/demo-data';
import { toTrustFacts } from '@/lib/trust-facts';

// Server-only loader. Business facts shown in the site chrome (header, footer,
// call bar) come only from the BusinessProfile row, read on the server at
// build/ISR time. Nothing here invents a value: a missing row, a blank field or
// unusable data is omitted (and logged, so the owner can find out why it
// vanished). The view types and the placeholder name live in src/lib/site.ts.

type ProfileFields = Pick<
  BusinessProfile,
  'name' | 'phone' | 'email' | 'address' | 'city' | 'state' | 'zip' | 'hours'
>;

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
type Day = (typeof DAYS)[number];
const DAY_LABELS: Record<Day, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'times must be HH:MM (24-hour)');
const span = z
  .strictObject({ open: time, close: time })
  .refine((s) => s.open < s.close, 'open must be before close');
// Strict: an unknown key ("monday", "Sat") is a typo, not a day to ignore.
const hoursSchema = z.strictObject(Object.fromEntries(DAYS.map((d) => [d, span.optional()])));

function warn(field: string, reason: string) {
  console.warn(`[business-profile] ${field} omitted: ${reason}`);
}

function present(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

// Phone keypad letters (E.161), so vanity numbers like 1-800-GOT-JUNK dial.
const KEYPAD: Record<string, string> = Object.fromEntries(
  ['abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'].flatMap((letters, i) =>
    [...letters].map((letter) => [letter, String(i + 2)]),
  ),
);
// A trailing extension: "x12", "ext 3", "ext. 3", ", ext. 3", "extension 45", "#7", ";ext=5".
const EXTENSION = /^(.*?)\s*,?\s*(?:;\s*ext=|ext\.?|extension|x|#)\s*(\d{1,6})\s*$/i;
// What a phone number may contain besides its extension (after normalising).
const PHONE_CHARACTERS = /^\+?[0-9a-z\s()./-]+$/i;
// Hyphen and dash look-alikes from copy-pasted numbers (‐ ‑ ‒ – — ― −).
const DASHES = /[‐-―−]/g;
// North American numbers: area code and exchange both start with 2-9.
const NANP = /^[2-9]\d{2}[2-9]\d{6}$/;
// Other countries: a country code starting 2-9, 8-15 digits in all (E.164).
const INTERNATIONAL = /^[2-9]\d{7,14}$/;

const toDigits = (text: string) =>
  text
    .toLowerCase()
    .replace(/[a-z]/g, (letter) => KEYPAD[letter])
    .replace(/\D/g, '');

/**
 * tel: href (RFC 3966) in E.164, or null when the number cannot be dialled reliably.
 * - North American numbers (no "+", or "+1") must be valid NANP numbers. Keypad
 *   letters are allowed only as the last 7 or 4 digits (1-800-GOT-JUNK, 1-800-555-JUNK).
 * - Other "+" numbers keep their country code: 8-15 digits, no letters; a "(0)"
 *   trunk prefix is dropped.
 * - Extensions become ";ext=". Unicode digits and dash look-alikes are normalised.
 * Anything else, such as surrounding words ("Tel ...", "... cell"), makes it undialable.
 */
export function toTelHref(phone: string): string | null {
  const normalized = phone.normalize('NFKC').replace(DASHES, '-');
  const match = normalized.match(EXTENSION);
  let main = (match ? match[1] : normalized).trim();
  const ext = match ? match[2] : null;
  if (!/^[\d(+]/.test(main) || !PHONE_CHARACTERS.test(main)) return null;

  const plus = main.startsWith('+');
  if (plus) main = main.replace(/\(\s*0\s*\)/, '');
  const hasLetters = /[a-z]/i.test(main);
  const digits = toDigits(main);

  let national: string | null = null;
  let e164: string | null = null;
  if (plus) {
    if (digits.startsWith('1')) national = digits.slice(1);
    else if (!hasLetters && INTERNATIONAL.test(digits)) e164 = `+${digits}`;
  } else {
    national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  }

  if (national !== null && hasLetters) {
    // Literal digits before the first letter, without the "1" country code.
    const literal = toDigits(main.split(/[a-z]/i)[0]);
    const literalNational = (plus || digits.length === 11) && literal.startsWith('1') ? literal.slice(1) : literal;
    if (literalNational.length !== 3 && literalNational.length !== 6) national = null;
  }
  if (national !== null && NANP.test(national)) e164 = `+1${national}`;

  if (!e164) return null;
  return `tel:${e164}${ext ? `;ext=${ext}` : ''}`;
}

/** "08:00" → "8:00 AM", "18:30" → "6:30 PM". */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

type HoursRun = { from: Day; to: Day; open: string; close: string };

/**
 * Groups consecutive days with identical hours. Returns null for no hours, and
 * null + a warning for unusable hours.
 */
function groupHours(value: unknown): HoursRun[] | null {
  const result = hoursSchema.safeParse(value);
  if (!result.success) {
    warn('hours', result.error.issues[0]?.message ?? 'invalid shape');
    return null;
  }

  const groups: HoursRun[] = [];
  let previousDayOpen = false;
  for (const day of DAYS) {
    const entry = result.data[day];
    if (!entry) {
      previousDayOpen = false;
      continue;
    }
    const last = groups.at(-1);
    if (last && previousDayOpen && last.open === entry.open && last.close === entry.close) {
      last.to = day;
    } else {
      groups.push({ from: day, to: day, open: entry.open, close: entry.close });
    }
    previousDayOpen = true;
  }
  return groups.length === 0 ? null : groups;
}

/**
 * Mon–Fri 8:00 AM – 6:00 PM. Only days present in the data are listed; a
 * missing day is not labelled "Closed" (that would be a business fact the
 * owner has not given). Returns null for no hours, and null + a warning for
 * unusable hours.
 */
export function parseHours(value: unknown): HoursGroup[] | null {
  return (
    groupHours(value)?.map((g) => ({
      days: g.from === g.to ? DAY_LABELS[g.from] : `${DAY_LABELS[g.from]}–${DAY_LABELS[g.to]}`,
      hours: `${formatTime(g.open)} – ${formatTime(g.close)}`,
    })) ?? null
  );
}

/** The same hours as parseHours, as days and "HH:MM" times for JSON-LD (no second warning for bad hours). */
export function parseHoursSpec(value: unknown): OpeningHoursSpec[] | null {
  return (
    groupHours(value)?.map((g) => ({
      days: DAYS.slice(DAYS.indexOf(g.from), DAYS.indexOf(g.to) + 1),
      opens: g.open,
      closes: g.close,
    })) ?? null
  );
}

/** Maps a BusinessProfile row to what the chrome shows; each unusable field is dropped. */
export function toBusinessContact(row: ProfileFields): BusinessContact {
  const name = present(row.name);
  if (!name) warn('name', 'blank');

  let phone: BusinessContact['phone'] = null;
  const phoneText = present(row.phone);
  if (!phoneText) {
    warn('phone', 'blank');
  } else {
    const href = toTelHref(phoneText);
    if (!href) warn('phone link', `"${phoneText}" is not a dialable number`);
    phone = { display: phoneText, href };
  }

  let email = present(row.email);
  if (!email) {
    warn('email', 'blank');
  } else if (!z.email().safeParse(email).success) {
    warn('email', `"${email}" is not a valid address`);
    email = null;
  }

  const parts = [present(row.address), present(row.city), present(row.state), present(row.zip)];
  let address: BusinessContact['address'] = null;
  if (parts.every(Boolean)) {
    const [street, city, state, zip] = parts as string[];
    address = { street, locality: `${city}, ${state} ${zip}` };
  } else {
    warn('address', 'street, city, state and ZIP must all be filled in');
  }

  return { name, phone, email, address, hours: parseHours(row.hours) };
}

/**
 * Maps a BusinessProfile row to the JSON-LD facts: the owner's own text,
 * trimmed, and a field is null when blank or unusable (no warnings: toBusinessContact
 * already logs them for the same row).
 */
export function toSchemaFacts(row: ProfileFields): BusinessSchemaFacts {
  const [street, city, state, zip] = [present(row.address), present(row.city), present(row.state), present(row.zip)];
  const email = present(row.email);
  const hours = hoursSchema.safeParse(row.hours).success ? parseHoursSpec(row.hours) : null;
  return {
    name: present(row.name),
    telephone: present(row.phone),
    email: email && z.email().safeParse(email).success ? email : null,
    address: street && city && state && zip ? { street, city, state, zip } : null,
    hours,
  };
}

export type ProfileReader = { businessProfile: Pick<PrismaClient['businessProfile'], 'findFirst'> };

/**
 * The business's first location: the oldest row, with id breaking ties so the
 * same row wins on every build/revalidation. Every BusinessProfile read uses it.
 */
export const PROFILE_ORDER = [{ createdAt: 'asc' as const }, { id: 'asc' as const }];

/** What pages show from one read of the BusinessProfile row: the chrome's contact details and the trust facts. */
export type ProfileSnapshot = {
  contact: BusinessContact | null;
  facts: TrustFacts;
  /** For the homepage LocalBusiness JSON-LD; null when there is no profile row. */
  schema: BusinessSchemaFacts | null;
  /** The row still holds demo data (src/lib/demo-data.ts): the site must not be indexed. False without a row. */
  demo: boolean;
};

/**
 * The oldest BusinessProfile row (the business's first location), contact and
 * trust columns in one read, so the header and the trust facts never come
 * from two different versions of the row.
 */
export async function findProfileSnapshot(db: ProfileReader): Promise<ProfileSnapshot> {
  const row = await db.businessProfile.findFirst({
    orderBy: PROFILE_ORDER,
    select: {
      name: true,
      phone: true,
      email: true,
      address: true,
      city: true,
      state: true,
      zip: true,
      hours: true,
      licenseNumber: true,
      insuranceInfo: true,
      yearsInBusiness: true,
      guarantees: true,
      paymentMethodsAccepted: true,
    },
  });
  if (!row) {
    warn('all contact details', 'no BusinessProfile row (pages show the placeholder name and no phone)');
    return { contact: null, facts: NO_TRUST_FACTS, schema: null, demo: false };
  }
  return { contact: toBusinessContact(row), facts: toTrustFacts(row), schema: toSchemaFacts(row), demo: isDemoBusiness(row) };
}

/** The contact details of the oldest BusinessProfile row, or null when there is none. */
export async function findBusinessProfile(db: ProfileReader): Promise<BusinessContact | null> {
  return (await findProfileSnapshot(db)).contact;
}

// One cached entry (data cache, hourly, tag "business-profile") for the whole snapshot.
const readProfileSnapshot = cachedRead('business-profile', CACHE_TAGS.businessProfile, () =>
  findProfileSnapshot(prisma),
);

/** The chrome's contact details, shared by the layout and pages. */
export const getBusinessProfile = cache(async () => (await readProfileSnapshot()).contact);

/** The facts for the homepage JSON-LD, from the same cached snapshot (null without a profile row). */
export const getBusinessSchemaFacts = cache(async () => (await readProfileSnapshot()).schema);

/** The homepage trust facts, from the same cached snapshot as getBusinessProfile. */
export const getTrustFacts = cache(async () => (await readProfileSnapshot()).facts);

/** Whether the stored profile still holds demo data, from the same cached snapshot. */
export const getIsDemoProfile = cache(async () => (await readProfileSnapshot()).demo);
