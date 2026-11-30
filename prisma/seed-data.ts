// Development data for `npm run db:seed` (local databases only): one FICTIONAL
// BusinessProfile, six services with fictional one-line descriptions, and a
// PLACEHOLDER list of real towns (see below).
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
// The six service types named in PRD.md Phase 1. Only name, slug and a one-line
// shortDescription (FICTIONAL wording, replaced by the owner's own). No pricing,
// no images; longDescription and processSteps are required columns, so they
// hold an empty string and an empty list (service pages are Task 5).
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
