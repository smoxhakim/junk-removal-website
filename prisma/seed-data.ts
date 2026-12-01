// Development data for `npm run db:seed` (local databases only): one FICTIONAL
// BusinessProfile, six services with fictional one-line descriptions and DRAFT
// page copy for the owner to review, and a PLACEHOLDER list of real towns (see
// below).
//
// None of this describes a real business. It exists so pages can be built
// before the owner supplies real details, and every value is replaced when
// they do. Values are deliberately recognisable as fake:
// - 555-0100..555-0199 numbers are reserved for fictional use
// - example.com is reserved for documentation (RFC 2606)
// License, insurance and years in business stay null: they are never invented.

// Fixed id so re-running the seed updates this row instead of adding another.
export const SEED_BUSINESS_PROFILE_ID = '00000000-0000-4000-8000-000000000001';

export const seedBusinessProfile = {
  name: 'Example Junk Removal',
  phone: '617-555-0142',
  email: 'hello@example.com',
  address: '123 Placeholder Street',
  city: 'Boston',
  state: 'MA',
  zip: '02108',
  // Same shape as BusinessProfile.hours: day -> { open, close }. No Sunday entry = closed.
  hours: {
    mon: { open: '08:00', close: '18:00' },
    tue: { open: '08:00', close: '18:00' },
    wed: { open: '08:00', close: '18:00' },
    thu: { open: '08:00', close: '18:00' },
    fri: { open: '08:00', close: '18:00' },
    sat: { open: '09:00', close: '15:00' },
  },
  licenseNumber: null,
  insuranceInfo: null,
  yearsInBusiness: null,
  guarantees: [] as string[],
  paymentMethodsAccepted: [] as string[],
  googleBusinessProfileId: null,
};

// ─── Services ────────────────────────────────────────────────────────────────
// The six service types named in PRD.md Phase 1: name, slug and a one-line
// shortDescription (FICTIONAL wording, replaced by the owner's own), plus the
// DRAFT long description and process steps below. No pricing, no images, no
// meta fields: those stay null until the owner supplies them.
// Fixed ids (…0101-…0106) so re-running the seed updates these rows.

export const SEED_SERVICES = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'residential-cleanouts',
    name: 'Residential cleanouts',
    shortDescription: 'Clearing unwanted items out of homes, basements, attics and garages.',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    slug: 'commercial-cleanouts',
    name: 'Commercial cleanouts',
    shortDescription: 'Clearing out offices, storefronts and other business spaces.',
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    slug: 'furniture-appliance-removal',
    name: 'Furniture and appliance removal',
    shortDescription: 'Taking away old furniture and household appliances.',
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    slug: 'estate-hoarding-cleanouts',
    name: 'Estate and hoarding cleanouts',
    shortDescription: 'Clearing out a home for an estate settlement or a hoarding cleanup.',
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    slug: 'construction-debris-removal',
    name: 'Construction debris removal',
    shortDescription: 'Hauling away debris left over from renovation and building work.',
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    slug: 'yard-waste-removal',
    name: 'Yard waste removal',
    shortDescription: 'Removing branches, brush and other yard waste.',
  },
] as const;

export type SeedServiceSlug = (typeof SEED_SERVICES)[number]['slug'];

// ─── Service page copy: DRAFT FOR THE OWNER TO REVIEW ────────────────────────
// Written by the developer so the service pages can be built and reviewed; not
// approved by the owner. The owner rewrites or approves every word before
// launch. Rules this draft follows (CLAUDE.md "No fake data"):
// - It says what each service is and how a job goes, nothing more.
// - No timing promises, prices, ratings, licence or insurance claims, eco or
//   donation claims, photo quotes or guarantees.
// - No lists of items taken or refused: what goes and what stays is an owner
//   fact (src/lib/service-content.ts shows a placeholder until it is supplied).
// longDescription is Markdown (paragraphs separated by a blank line).
// processSteps is the column's shape: an ordered array of { title, body }.

export type ProcessStep = { title: string; body: string };

export const DRAFT_SERVICE_COPY: Record<SeedServiceSlug, { longDescription: string; processSteps: ProcessStep[] }> = {
  'residential-cleanouts': {
    longDescription: [
      'A residential cleanout clears unwanted things out of a home: one room, a basement, an attic, a garage or the whole house.',
      'You show the crew what goes and what stays. They carry the items out, load them onto the truck and take them away.',
      'People book one before a move, during a renovation, when a room needs a new use, or simply to get space back.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Tell us what needs to go', body: 'Use the quote form to describe what needs to go and where it is in the home.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'Walk the crew through', body: 'On the day, show the crew each room and point out what to take and what to leave.' },
      { title: 'We load it and haul it away', body: 'The crew carries everything out, loads the truck and takes it away.' },
    ],
  },
  'commercial-cleanouts': {
    longDescription: [
      'A commercial cleanout clears unwanted furniture, fixtures and other items out of a business space: an office, a storefront, a stockroom or a unit between tenants.',
      'The job is planned with you: when the crew can work in the space, how they get in, and any building rules they need to follow, such as a loading dock or an elevator booking.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Describe the space', body: 'Use the quote form to tell us what needs to go, where the space is and how to get in.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'Agree on the plan', body: 'We agree on when the crew can work and the building rules they need to follow.' },
      { title: 'We clear the space', body: 'The crew carries the items out, loads the truck and takes them away.' },
    ],
  },
  'furniture-appliance-removal': {
    longDescription: [
      'Furniture and appliance removal takes away the furniture and household appliances you no longer want, one piece or several.',
      'Show the crew where each piece is. They carry it out, load it onto the truck and take it away.',
      'It can be a job on its own or part of a larger cleanout.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Tell us what needs to go', body: 'Use the quote form to describe each piece and where it is.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'We haul it away', body: 'On the day, the crew carries each piece out, loads the truck and takes it away.' },
    ],
  },
  'estate-hoarding-cleanouts': {
    longDescription: [
      'An estate cleanout clears a home after a death or a move into care, often while a family is settling the estate. A hoarding cleanout clears a home where belongings have built up over many years.',
      'Both are planned with the family. You decide what is kept, what is set aside for relatives and what goes, and the crew works around those decisions.',
      'Tell us about the home and anything that needs special handling, and we plan the job with you.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Tell us about the home', body: 'Use the quote form to describe the home and what needs to go.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'Set aside what stays', body: 'Mark or set aside everything the family is keeping, so the crew knows what to leave.' },
      { title: 'We clear the home', body: 'The crew carries out what goes, loads the truck and takes it away.' },
    ],
  },
  'construction-debris-removal': {
    longDescription: [
      'Construction debris removal hauls away what is left over after renovation or building work, from a single room to a larger project.',
      'It suits homeowners finishing a renovation and contractors clearing a site.',
      'Tell us what the debris is, roughly how much there is and where it is on the property.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Describe the debris', body: 'Use the quote form to tell us what the debris is, roughly how much there is and where it is.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'We load it and haul it away', body: 'The crew loads the debris onto the truck and takes it away.' },
    ],
  },
  'yard-waste-removal': {
    longDescription: [
      'Yard waste removal takes away what builds up in a yard or garden, for example after a seasonal cleanup, pruning or a storm.',
      'Show the crew where the yard waste is. They load it onto the truck and take it away.',
    ].join('\n\n'),
    processSteps: [
      { title: 'Tell us what needs to go', body: 'Use the quote form to describe the yard waste and where it is on the property.' },
      { title: 'Get a quote', body: 'We reply with a quote for the job.' },
      { title: 'We load it and haul it away', body: 'The crew loads the yard waste onto the truck and takes it away.' },
    ],
  },
};

// ─── Service areas: PLACEHOLDER COVERAGE ─────────────────────────────────────
// Real Greater Boston town names with their state and county, but NOT the
// business's real coverage: which towns it serves is an owner fact that has not
// been supplied yet. This list exists only so the homepage and the service-areas
// page can be built, and is replaced in full by the owner's list.
// introContent, zipCodes, lat/lng and the other fields stay empty/null.
// isActive is true because the column defaults to false and pages list only
// active towns. Fixed ids (…0201-…0208).

export const PLACEHOLDER_SERVICE_AREAS = [
  { id: '00000000-0000-4000-8000-000000000201', slug: 'boston', name: 'Boston', state: 'MA', county: 'Suffolk County' },
  { id: '00000000-0000-4000-8000-000000000202', slug: 'brookline', name: 'Brookline', state: 'MA', county: 'Norfolk County' },
  { id: '00000000-0000-4000-8000-000000000203', slug: 'cambridge', name: 'Cambridge', state: 'MA', county: 'Middlesex County' },
  { id: '00000000-0000-4000-8000-000000000204', slug: 'malden', name: 'Malden', state: 'MA', county: 'Middlesex County' },
  { id: '00000000-0000-4000-8000-000000000205', slug: 'medford', name: 'Medford', state: 'MA', county: 'Middlesex County' },
  { id: '00000000-0000-4000-8000-000000000206', slug: 'newton', name: 'Newton', state: 'MA', county: 'Middlesex County' },
  { id: '00000000-0000-4000-8000-000000000207', slug: 'quincy', name: 'Quincy', state: 'MA', county: 'Norfolk County' },
  { id: '00000000-0000-4000-8000-000000000208', slug: 'somerville', name: 'Somerville', state: 'MA', county: 'Middlesex County' },
] as const;
