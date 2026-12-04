// Schema of the content file (content/demo.json, content/site.json) that
// `npm run content:apply` loads. Strict: an unknown field is a typo, not data
// to ignore, and every problem is reported with its path. content/README.md
// documents each field. Database-free.
import { z } from 'zod';
import { isDemoAddress, isDemoEmail, isDemoPhone } from '../src/lib/demo-data';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must be HH:MM (24-hour)');
const span = z.strictObject({ open: time, close: time }).refine((s) => s.open < s.close, 'open must be before close');
// Same shape the site reads (src/lib/business-profile.ts): a missing day means closed.
const hours = z.strictObject(Object.fromEntries(DAYS.map((d) => [d, span.optional()])));

const text = z.string().trim().min(1, 'must not be empty');
const slug = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase words joined by hyphens, like "yard-waste-removal"');
const state = z.string().regex(/^[A-Z]{2}$/, 'must be a two-letter state code, like "MA"');
const httpsUrl = z.url({ protocol: /^https$/, error: 'must be an https URL' });

// An optional field left out is left unchanged on update (and null/empty on
// create); null clears it. Required fields are the columns that cannot be null.
const businessProfile = z.strictObject({
  name: text,
  phone: text.max(32),
  email: text.max(254),
  address: text,
  city: text,
  state,
  zip: z.string().regex(/^\d{5}(?:-\d{4})?$/, 'must be a ZIP code, like "02108"'),
  hours,
  licenseNumber: text.nullable().optional(),
  insuranceInfo: text.nullable().optional(),
  yearsInBusiness: z.number().int().min(1).max(200).nullable().optional(),
  guarantees: z.array(text).optional(),
  paymentMethodsAccepted: z.array(text).optional(),
  googleBusinessProfileId: text.nullable().optional(),
});

const service = z.strictObject({
  slug,
  name: text,
  shortDescription: text,
  /** Markdown. */
  longDescription: text,
  processSteps: z.array(z.strictObject({ title: text, body: text })).min(1),
  pricingGuidance: text.nullable().optional(),
  heroImage: httpsUrl.nullable().optional(),
  isActive: z.boolean().optional(),
  metaTitle: text.nullable().optional(),
  metaDescription: text.nullable().optional(),
});

const serviceArea = z.strictObject({
  slug,
  name: text,
  state,
  county: text.nullable().optional(),
  zipCodes: z.array(z.string().regex(/^\d{5}$/, 'must be a 5-digit ZIP code')).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  introContent: text.nullable().optional(),
  isActive: z.boolean().optional(),
  metaTitle: text.nullable().optional(),
  metaDescription: text.nullable().optional(),
});

function uniqueSlugs(rows: { slug: string }[], list: string, ctx: z.RefinementCtx) {
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    if (seen.has(row.slug)) ctx.addIssue({ code: 'custom', path: [list, index, 'slug'], message: `duplicate slug "${row.slug}"` });
    seen.add(row.slug);
  });
}

export const contentSchema = z
  .strictObject({
    /** true only in content/demo.json: fictional data, never for a real site. */
    demo: z.boolean().optional(),
    businessProfile,
    services: z.array(service).min(1),
    serviceAreas: z.array(serviceArea).min(1),
  })
  .superRefine((content, ctx) => {
    uniqueSlugs(content.services, 'services', ctx);
    uniqueSlugs(content.serviceAreas, 'serviceAreas', ctx);
    // A real site file must not carry demo values: they would keep the site noindex.
    if (content.demo !== true) {
      const { phone, email, address } = content.businessProfile;
      const demoFields: [string, boolean][] = [
        ['phone', isDemoPhone(phone)],
        ['email', isDemoEmail(email)],
        ['address', isDemoAddress(address)],
      ];
      for (const [field, isDemo] of demoFields) {
        if (isDemo) {
          ctx.addIssue({
            code: 'custom',
            path: ['businessProfile', field],
            message: 'is a demo value (555-01xx phone, example.com email or placeholder address) but "demo" is not true: supply the owner\'s real value',
          });
        }
      }
    }
  });

export type ContentFile = z.infer<typeof contentSchema>;

export type ParsedContent = { ok: true; content: ContentFile } | { ok: false; problems: string[] };

/** Validates the parsed JSON; every problem is "path: message" (path like services[2].slug). */
export function parseContent(json: unknown): ParsedContent {
  const result = contentSchema.safeParse(json);
  if (result.success) return { ok: true, content: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => {
      const path = issue.path.reduce<string>((acc, part) => (typeof part === 'number' ? `${acc}[${part}]` : acc ? `${acc}.${String(part)}` : String(part)), '');
      return `${path || '(file)'}: ${issue.message}`;
    }),
  };
}
