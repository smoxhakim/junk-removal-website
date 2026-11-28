// FICTIONAL development data for `npm run db:seed` (local databases only).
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
