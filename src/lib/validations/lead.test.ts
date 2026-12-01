import { describe, expect, it } from 'vitest';
import { cleanUtm, LEAD_LIMITS, leadFieldErrors, leadSchema, phoneDigits } from './lead';

// Fictional values: 555-01xx numbers and example.com are reserved for examples.
const valid = { name: 'Fixture Person', phone: '617-555-0123', zip: '02139' };

const errorsFor = (input: Record<string, unknown>) => {
  const parsed = leadSchema.safeParse(input);
  return parsed.success ? {} : leadFieldErrors(parsed.error);
};

describe('leadSchema', () => {
  it('accepts name, phone and ZIP alone, trimmed, with blank optional fields as undefined', () => {
    const parsed = leadSchema.parse({
      name: '  Fixture Person ',
      phone: ' (617) 555-0123 ',
      zip: ' 02139 ',
      email: '',
      address: '   ',
      service: '',
      description: '',
      website: '',
    });
    expect(parsed).toEqual({ name: 'Fixture Person', phone: '(617) 555-0123', zip: '02139', website: '' });
  });

  it('accepts every field filled in, ZIP+4 and a +1 phone', () => {
    const parsed = leadSchema.parse({
      ...valid,
      phone: '+1 617 555 0123',
      zip: '02139-1234',
      email: ' fixture@example.com ',
      address: '1 Fixture Way, Boston',
      service: 'fixture-hauling',
      description: 'Old couch\nand a mattress.',
      utm_source: 'fixture',
      utm_medium: 'cpc',
    });
    expect(parsed.email).toBe('fixture@example.com');
    expect(parsed.description).toBe('Old couch\nand a mattress.');
    expect(parsed.utm_medium).toBe('cpc');
  });

  it.each(['name', 'phone', 'zip'])('requires %s', (field) => {
    expect(errorsFor({ ...valid, [field]: '' })[field as 'name']).toMatch(/^Enter your/);
    const rest: Record<string, string> = { ...valid };
    delete rest[field];
    expect(leadSchema.safeParse(rest).success).toBe(false);
  });

  it.each([
    ['name', LEAD_LIMITS.name],
    ['address', LEAD_LIMITS.address],
    ['description', LEAD_LIMITS.description],
    ['email', LEAD_LIMITS.email],
    ['phone', LEAD_LIMITS.phone],
  ])('rejects a %s longer than %i characters', (field, max) => {
    const tooLong = field === 'email' ? `${'a'.repeat(max)}@example.com` : '1'.repeat(max + 1);
    expect(errorsFor({ ...valid, [field]: tooLong })[field as 'name']).toBeTruthy();
  });

  it('rejects an over-long honeypot', () => {
    expect(leadSchema.safeParse({ ...valid, website: 'x'.repeat(LEAD_LIMITS.website + 1) }).success).toBe(false);
  });

  it('cleans utm values instead of rejecting the lead: cut to length, control characters out, non-strings dropped', () => {
    const parsed = leadSchema.parse({
      ...valid,
      utm_source: 'x'.repeat(LEAD_LIMITS.utm + 50),
      utm_campaign: 'spring\r\nsale\u0000',
      utm_medium: '\t',
      utm_term: 42,
    });
    expect(parsed.utm_source).toHaveLength(LEAD_LIMITS.utm);
    expect(parsed.utm_campaign).toBe('spring sale');
    expect(parsed.utm_medium).toBeUndefined();
    expect(parsed.utm_term).toBeUndefined();
    expect(cleanUtm(undefined)).toBeUndefined();
  });

  it.each(['0213', '021399', 'ABCDE', '02139-12', '02139 1234'])('rejects the ZIP %j with a fix-it message', (zip) => {
    expect(errorsFor({ ...valid, zip }).zip).toBe('Enter a 5-digit ZIP, like 02139.');
  });

  it.each(['555-0123', '617-555-01234', '2617-555-0123', 'call me', '617-555-0123 x', '617<555>0123'])(
    'rejects the phone %j',
    (phone) => {
      expect(errorsFor({ ...valid, phone }).phone).toBe('Enter a 10-digit phone number, like 617-555-0123.');
    },
  );

  it.each(['not-an-email', 'a@b', 'a b@example.com', 'a@example.com\r\nBcc: x@example.com', '<a@example.com>'])(
    'rejects the email %j',
    (email) => {
      expect(errorsFor({ ...valid, email }).email).toBeTruthy();
    },
  );

  it('rejects line breaks and control characters in one-line fields, but allows line breaks in the description', () => {
    expect(errorsFor({ ...valid, name: 'Fixture\r\nBcc: x@example.com' }).name).toBeTruthy();
    expect(errorsFor({ ...valid, address: '1 Fixture Way\u0000' }).address).toBeTruthy();
    expect(errorsFor({ ...valid, description: 'one\ntwo\r\nthree\ttabbed' })).toEqual({});
    expect(errorsFor({ ...valid, description: 'bell\u0007' }).description).toBeTruthy();
  });

  it('rejects a service that is not a slug', () => {
    expect(errorsFor({ ...valid, service: '../etc' }).service).toBe('Choose a service from the list.');
    expect(errorsFor({ ...valid, service: 'Fixture Hauling' }).service).toBeTruthy();
  });

  it('rejects unknown fields and non-string values', () => {
    expect(leadSchema.safeParse({ ...valid, status: 'booked' }).success).toBe(false);
    expect(leadSchema.safeParse({ ...valid, serviceId: '00000000-0000-0000-0000-000000000000' }).success).toBe(false);
    expect(leadSchema.safeParse({ ...valid, zip: 2139 }).success).toBe(false);
    expect(leadSchema.safeParse({ ...valid, name: ['Fixture'] }).success).toBe(false);
  });

  it('reports the first message per visible field only', () => {
    const parsed = leadSchema.safeParse({ name: '', phone: '', zip: '', extra: 1 });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(leadFieldErrors(parsed.error)).toEqual({
        name: 'Enter your name.',
        phone: 'Enter your phone number.',
        zip: 'Enter your ZIP code.',
      });
    }
  });
});

describe('phoneDigits', () => {
  it('keeps 10 digits, drops a leading US 1, and refuses anything else', () => {
    expect(phoneDigits('(617) 555-0123')).toBe('6175550123');
    expect(phoneDigits('+1 617 555 0123')).toBe('6175550123');
    expect(phoneDigits('555-0123')).toBeNull();
    expect(phoneDigits('2 617 555 0123')).toBeNull();
  });
});
