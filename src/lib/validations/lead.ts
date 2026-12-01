import { z } from 'zod';

// Shared Zod schema for the quote request form: the client form (React Hook
// Form resolver) and POST /api/leads parse with the same schema, so a value
// the form accepts is one the server accepts.
//
// Every field is a string as typed (empty string for a blank optional field),
// trimmed and length-limited. Blank optional fields come out as undefined.
// Unknown fields are rejected (z.strictObject).

export const LEAD_LIMITS = {
  name: 100,
  phone: 32,
  email: 254,
  address: 200,
  zip: 10,
  service: 100,
  description: 2000,
  website: 500,
  utm: 200,
} as const;

/** Control characters (line breaks included): never allowed in a one-line field. */
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const CONTROL_CHARS_GLOBAL = new RegExp(CONTROL_CHARS.source, 'g');
/** Control characters other than tab and line breaks: never allowed in the description. */
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const blankToUndefined = (value: string) => value || undefined;

function oneLine(max: number, tooLong: string) {
  return z
    .string()
    .trim()
    .max(max, tooLong)
    .refine((value) => !CONTROL_CHARS.test(value), 'Use letters, numbers and punctuation only.');
}

/** A phone number with 10 digits, or 11 starting with 1 (US). */
export function phoneDigits(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  return null;
}

const PHONE_MESSAGE = 'Enter a 10-digit phone number, like 617-555-0123.';
const ZIP_MESSAGE = 'Enter a 5-digit ZIP, like 02139.';
// Same shape the browser's type="email" accepts, without spaces or angle brackets.
export const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * A campaign value from the landing URL, cleaned instead of validated: the
 * visitor never typed it and cannot fix it, so a bad value must never cost the
 * lead. Control characters become spaces, the value is cut to length, and
 * anything that is not a string is dropped.
 */
export function cleanUtm(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(CONTROL_CHARS_GLOBAL, ' ').replace(/\s+/g, ' ').trim().slice(0, LEAD_LIMITS.utm).trim();
  return cleaned || undefined;
}

const utmField = z.unknown().transform(cleanUtm).optional();

export const leadSchema = z.strictObject({
  name: oneLine(LEAD_LIMITS.name, `Keep your name under ${LEAD_LIMITS.name} characters.`).min(1, 'Enter your name.'),
  phone: oneLine(LEAD_LIMITS.phone, PHONE_MESSAGE)
    .min(1, 'Enter your phone number.')
    .refine((value) => value === '' || (/^[0-9+().\-\s]+$/.test(value) && phoneDigits(value) !== null), PHONE_MESSAGE),
  zip: z
    .string()
    .trim()
    .min(1, 'Enter your ZIP code.')
    .max(LEAD_LIMITS.zip, ZIP_MESSAGE)
    .regex(/^\d{5}(-\d{4})?$/, ZIP_MESSAGE),
  /** Service slug; blank means "not sure". An unknown slug is stored as no service. */
  service: z
    .string()
    .trim()
    .max(LEAD_LIMITS.service, 'Choose a service from the list.')
    .refine((value) => value === '' || SLUG_PATTERN.test(value), 'Choose a service from the list.')
    .transform(blankToUndefined)
    .optional(),
  email: z
    .string()
    .trim()
    .max(LEAD_LIMITS.email, `Enter an email address under ${LEAD_LIMITS.email} characters.`)
    .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter an email address like name@example.com.')
    .transform(blankToUndefined)
    .optional(),
  address: oneLine(LEAD_LIMITS.address, `Keep the address under ${LEAD_LIMITS.address} characters.`)
    .transform(blankToUndefined)
    .optional(),
  description: z
    .string()
    .trim()
    .max(LEAD_LIMITS.description, `Keep the description under ${LEAD_LIMITS.description.toLocaleString('en-US')} characters.`)
    .refine((value) => !CONTROL_CHARS_MULTILINE.test(value), 'Use letters, numbers and punctuation only.')
    .transform(blankToUndefined)
    .optional(),
  /**
   * Honeypot: hidden from people, so it stays empty. POST /api/leads checks it
   * before validating and answers a filled one like a success without storing
   * or sending anything.
   */
  website: z.string().max(LEAD_LIMITS.website).optional(),
  utm_source: utmField,
  utm_medium: utmField,
  utm_campaign: utmField,
  utm_term: utmField,
  utm_content: utmField,
});

/** What the form holds (every field a string). */
export type LeadFormValues = z.input<typeof leadSchema>;
/** What the server stores from (trimmed, blanks as undefined). */
export type LeadInput = z.output<typeof leadSchema>;

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/** Field names a visitor fills in (honeypot and utm_* excluded), in form order. */
export const LEAD_FORM_FIELDS = ['name', 'phone', 'zip', 'service', 'email', 'address', 'description'] as const;
export type LeadFormField = (typeof LEAD_FORM_FIELDS)[number];

/** The first message per visible field, for the API's 400 response and the form. */
export function leadFieldErrors(error: z.ZodError): Partial<Record<LeadFormField, string>> {
  const out: Partial<Record<LeadFormField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && (LEAD_FORM_FIELDS as readonly string[]).includes(field)) {
      const key = field as LeadFormField;
      out[key] ??= issue.message;
    }
  }
  return out;
}
