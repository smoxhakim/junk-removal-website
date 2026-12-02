// Parts of the quote request validation that need no Zod: the form imports
// these directly so Zod stays out of the page's initial JavaScript (the form
// loads the schema in its own chunk on first use; see quote-form.tsx).
// src/lib/validations/lead.ts re-exports all of it next to the schema.

export const LEAD_LIMITS = {
  name: 100,
  phone: 32,
  email: 254,
  address: 200,
  zip: 10,
  service: 100,
  description: 2000,
  qf_hp: 500,
  utm: 200,
} as const;

const CONTROL_CHARS_GLOBAL = /[\u0000-\u001f\u007f]/g;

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

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/** Field names a visitor fills in (honeypot and utm_* excluded), in form order. */
export const LEAD_FORM_FIELDS = ['name', 'phone', 'zip', 'service', 'email', 'address', 'description'] as const;
export type LeadFormField = (typeof LEAD_FORM_FIELDS)[number];
