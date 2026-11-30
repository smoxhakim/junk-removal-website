import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findBusinessProfile,
  formatTime,
  parseHours,
  toBusinessContact,
  toTelHref,
} from './business-profile';

// src/lib/prisma.ts throws at import without DATABASE_URL; these tests never query.
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

// Test fixture (fictional, 555-01xx and example.com are reserved for examples).
const row = {
  name: 'Fixture Hauling',
  phone: '617-555-0199',
  email: 'fixture@example.com',
  address: '1 Fixture Way',
  city: 'Boston',
  state: 'MA',
  zip: '02108',
  hours: {
    mon: { open: '08:00', close: '18:00' },
    tue: { open: '08:00', close: '18:00' },
    wed: { open: '08:00', close: '18:00' },
    thu: { open: '08:00', close: '18:00' },
    fri: { open: '08:00', close: '18:00' },
    sat: { open: '09:00', close: '15:00' },
  },
};

const warnings = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('toTelHref', () => {
  it.each([
    ['617-555-0199', 'tel:+16175550199'],
    ['(617) 555 0199', 'tel:+16175550199'],
    ['1-617-555-0199', 'tel:+16175550199'],
    ['+44 20 7946 0958', 'tel:+442079460958'],
  ])('%s → %s', (input, href) => {
    expect(toTelHref(input)).toBe(href);
  });

  it.each([
    // A '+' number keeps its own country code, whatever its length.
    ['+49 89 123456', 'tel:+4989123456'],
    ['+65 6123 4567', 'tel:+6561234567'],
    ['+1 617 555 0199', 'tel:+16175550199'],
    // Extensions survive as RFC 3966 ;ext=.
    ['617-555-0142 x12', 'tel:+16175550142;ext=12'],
    ['617-555-0142 ext. 3', 'tel:+16175550142;ext=3'],
    ['+1 617 555 0123;ext=5', 'tel:+16175550123;ext=5'],
    ['+1-800-GOT-JUNK', 'tel:+18004685865'],
    ['1-800-555-JUNK', 'tel:+18005555865'],
    // Copy-pasted punctuation: en dash, non-breaking hyphen (U+2011), full-width plus, slash.
    ['617–555–0142', 'tel:+16175550142'],
    ['617‑555‑0142', 'tel:+16175550142'],
    ['＋1 617 555 0142', 'tel:+16175550142'],
    ['617/555-0142', 'tel:+16175550142'],
    ['(617) 555-0142, ext. 3', 'tel:+16175550142;ext=3'],
    // The "(0)" trunk prefix is not dialled after a country code.
    ['+44 (0)20 7946 0958', 'tel:+442079460958'],
    // Vanity numbers map letters to keypad digits (E.161).
    ['1-800-GOT-JUNK', 'tel:+18004685865'],
  ])('%s → %s', (input, href) => {
    expect(toTelHref(input)).toBe(href);
  });

  it.each([
    '555-0199',
    'call us',
    '617-555-01999-1',
    '1-617-555-014', // mistyped: 10 digits but area code 161 is not valid in North America
    '055-555-0199', // area code cannot start with 0
    // Trailing words or symbols after a '+1' number must not become dialled digits.
    '+1 617 555 0123 cell',
    '+1 617 555 0123 24/7',
    '+1 617-555-0123 Main',
    '+1 617 555 0123 x',
    '+1 555 0123',
    '+1-800-555-0199 opt 2',
    '+44 20 7946 0958 office', // letters are only keypad digits for North American numbers
    // A word next to a local number must not turn into dialled digits.
    'Tel 555-1234',
    'Fax 555-1234',
    '867-5309 now',
    '+0 1234 5678', // no country code starts with 0
  ])('%s cannot be dialled reliably → null', (input) => {
    expect(toTelHref(input)).toBeNull();
  });
});

describe('formatTime', () => {
  it.each([
    ['08:00', '8:00 AM'],
    ['00:30', '12:30 AM'],
    ['12:00', '12:00 PM'],
    ['18:05', '6:05 PM'],
  ])('%s → %s', (input, output) => {
    expect(formatTime(input)).toBe(output);
  });
});

describe('parseHours', () => {
  it('groups consecutive days with the same hours', () => {
    expect(parseHours(row.hours)).toEqual([
      { days: 'Mon–Fri', hours: '8:00 AM – 6:00 PM' },
      { days: 'Sat', hours: '9:00 AM – 3:00 PM' },
    ]);
  });

  it('does not group across a day with no entry, and never invents "Closed"', () => {
    const same = { open: '08:00', close: '12:00' };
    expect(parseHours({ mon: same, wed: same })).toEqual([
      { days: 'Mon', hours: '8:00 AM – 12:00 PM' },
      { days: 'Wed', hours: '8:00 AM – 12:00 PM' },
    ]);
  });

  it('returns null without a warning when no hours are given', () => {
    const warn = warnings();
    expect(parseHours({})).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ['a misspelt day', { monday: { open: '08:00', close: '18:00' } }],
    ['a time without leading zero', { mon: { open: '8:00', close: '18:00' } }],
    ['open after close', { mon: { open: '18:00', close: '08:00' } }],
    ['a partly broken week', { mon: { open: '08:00', close: '18:00' }, tue: { open: '08:00' } }],
    ['not an object', 'Mon-Fri 8-6'],
    ['null', null],
  ])('omits all hours and warns for %s', (_label, value) => {
    const warn = warnings();
    expect(parseHours(value)).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^\[business-profile\] hours omitted: /));
  });
});

describe('toBusinessContact', () => {
  it('maps a complete row', () => {
    const warn = warnings();
    expect(toBusinessContact(row)).toEqual({
      name: 'Fixture Hauling',
      phone: { display: '617-555-0199', href: 'tel:+16175550199' },
      email: 'fixture@example.com',
      address: { street: '1 Fixture Way', locality: 'Boston, MA 02108' },
      hours: [
        { days: 'Mon–Fri', hours: '8:00 AM – 6:00 PM' },
        { days: 'Sat', hours: '9:00 AM – 3:00 PM' },
      ],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ['name', { name: '  ' }, { name: null }],
    ['phone', { phone: '' }, { phone: null }],
    ['email', { email: '' }, { email: null }],
    ['email', { email: 'call us' }, { email: null }],
    ['email', { email: 'a@b.com?bcc=x@y.com' }, { email: null }],
    ['address', { city: '' }, { address: null }],
  ])('omits an unusable %s and logs why', (field, patch, expected) => {
    const warn = warnings();
    expect(toBusinessContact({ ...row, ...patch })).toMatchObject(expected);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(`[business-profile] ${field} omitted`));
  });

  it('keeps an undiallable phone as text without a tel: link, and logs why', () => {
    const warn = warnings();
    expect(toBusinessContact({ ...row, phone: 'ask for Sam' }).phone).toEqual({ display: 'ask for Sam', href: null });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('phone link omitted'));
  });
});

describe('findBusinessProfile', () => {
  it('returns null and logs it when there is no row', async () => {
    const warn = warnings();
    const findFirst = vi.fn().mockResolvedValue(null);
    expect(await findBusinessProfile({ businessProfile: { findFirst } } as never)).toBeNull();
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no BusinessProfile row'));
  });

  it('maps the oldest row', async () => {
    const findFirst = vi.fn().mockResolvedValue(row);
    expect(await findBusinessProfile({ businessProfile: { findFirst } } as never)).toMatchObject({
      name: 'Fixture Hauling',
      phone: { href: 'tel:+16175550199' },
    });
  });
});
