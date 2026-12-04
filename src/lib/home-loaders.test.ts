import { afterEach, describe, expect, it, vi } from 'vitest';
import { findActiveTowns } from './service-areas';
import { allowedHeroImage, findServicePages, parseProcessSteps, toServiceSummary } from './services';
import { NO_TRUST_FACTS } from './site';
import { findProfileSnapshot } from './business-profile';
import { toTrustFacts } from './trust-facts';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));

afterEach(() => {
  vi.restoreAllMocks();
});

const warnings = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

// Fixture rows (fictional).
const trustRow = {
  licenseNumber: '  Fixture license 0000 ',
  insuranceInfo: 'Fixture insurance wording',
  yearsInBusiness: 7,
  guarantees: ['Fixture guarantee', ' ', 'Fixture guarantee', 'Second fixture guarantee'],
  paymentMethodsAccepted: ['Fixture card', ''],
};

describe('toTrustFacts', () => {
  it("keeps the owner's wording, trimmed, without blanks or repeats", () => {
    expect(toTrustFacts(trustRow)).toEqual({
      license: 'Fixture license 0000',
      insurance: 'Fixture insurance wording',
      yearsInBusiness: 7,
      guarantees: ['Fixture guarantee', 'Second fixture guarantee'],
      paymentMethods: ['Fixture card'],
    });
  });

  it('treats blank text and empty lists as missing', () => {
    expect(
      toTrustFacts({ licenseNumber: ' ', insuranceInfo: null, yearsInBusiness: null, guarantees: [], paymentMethodsAccepted: [] }),
    ).toEqual(NO_TRUST_FACTS);
  });

  it.each([0, -3, 2.5, 2009])('drops %s years in business and logs why', (years) => {
    const warn = warnings();
    expect(toTrustFacts({ ...trustRow, yearsInBusiness: years }).yearsInBusiness).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('yearsInBusiness omitted'));
  });
});

describe('findProfileSnapshot', () => {
  it('reads contact and trust facts from one row (oldest first)', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      ...trustRow,
      name: 'Fixture Hauling',
      phone: '617-555-0199',
      email: 'fixture@example.com',
      address: '1 Fixture Way',
      city: 'Boston',
      state: 'MA',
      zip: '02108',
      hours: {},
    });
    const snapshot = await findProfileSnapshot({ businessProfile: { findFirst } } as never);
    expect(snapshot.facts.license).toBe('Fixture license 0000');
    expect(snapshot.contact?.name).toBe('Fixture Hauling');
    expect(snapshot.demo).toBe(true); // the fixture's 555-01xx phone and example.com email
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
    );
  });

  it('returns no contact and no facts without a row', async () => {
    warnings();
    const findFirst = vi.fn().mockResolvedValue(null);
    expect(await findProfileSnapshot({ businessProfile: { findFirst } } as never)).toEqual({ contact: null, facts: NO_TRUST_FACTS, schema: null, demo: false });
  });
});

describe('findServicePages', () => {
  const row = (overrides: Record<string, unknown>) => ({
    slug: 'fixture-a',
    name: 'Fixture A',
    shortDescription: 'Fixture description.',
    longDescription: 'Fixture long description.',
    processSteps: [{ title: 'Fixture step', body: 'Fixture body.' }],
    pricingGuidance: null,
    heroImage: null,
    metaTitle: null,
    metaDescription: null,
    ...overrides,
  });

  it('lists active services by name, trimmed, with blank text as null', async () => {
    const findMany = vi.fn().mockResolvedValue([
      row({ name: 'Fixture A ', shortDescription: ' Fixture description. ', pricingGuidance: ' Fixture pricing. ' }),
      row({ slug: 'fixture-b', name: 'Fixture B', shortDescription: '  ', longDescription: ' ', pricingGuidance: '' }),
    ]);
    expect(await findServicePages({ service: { findMany } } as never)).toEqual([
      {
        slug: 'fixture-a',
        name: 'Fixture A',
        shortDescription: 'Fixture description.',
        longDescription: 'Fixture long description.',
        processSteps: [{ title: 'Fixture step', body: 'Fixture body.' }],
        pricingGuidance: 'Fixture pricing.',
        heroImage: null,
        metaTitle: null,
        metaDescription: null,
      },
      {
        slug: 'fixture-b',
        name: 'Fixture B',
        shortDescription: null,
        longDescription: null,
        processSteps: [{ title: 'Fixture step', body: 'Fixture body.' }],
        pricingGuidance: null,
        heroImage: null,
        metaTitle: null,
        metaDescription: null,
      },
    ]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true }, orderBy: [{ name: 'asc' }, { slug: 'asc' }] }),
    );
  });

  it('skips a service with a blank name and logs it', async () => {
    const warn = warnings();
    const findMany = vi.fn().mockResolvedValue([row({ slug: 'fixture-blank', name: ' ' })]);
    expect(await findServicePages({ service: { findMany } } as never)).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"fixture-blank" omitted'));
  });

  it('maps to the homepage summary (name and short description)', async () => {
    const findMany = vi.fn().mockResolvedValue([row({})]);
    const [page] = await findServicePages({ service: { findMany } } as never);
    expect(toServiceSummary(page)).toEqual({ slug: 'fixture-a', name: 'Fixture A', description: 'Fixture description.' });
  });
});

describe('parseProcessSteps', () => {
  it('keeps ordered { title, body } steps, trimmed, without extra keys', () => {
    expect(
      parseProcessSteps('fixture', [
        { title: ' First ', body: ' One. ', extra: true },
        { title: 'Second', body: '' },
      ]),
    ).toEqual([
      { title: 'First', body: 'One.' },
      { title: 'Second', body: '' },
    ]);
    expect(parseProcessSteps('fixture', [])).toEqual([]);
  });

  it.each([
    ['not an array', { title: 'x', body: 'y' }],
    ['a blank title', [{ title: ' ', body: 'y' }]],
    ['a missing body', [{ title: 'x' }]],
    ['a string', 'step one'],
    ['null', null],
  ])('treats %s as no steps and logs it', (_case, value) => {
    const warn = warnings();
    expect(parseProcessSteps('fixture-bad', value)).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('processSteps of "fixture-bad" omitted'));
  });
});

describe('allowedHeroImage', () => {
  it('keeps an https URL on one subdomain of r2.dev', () => {
    expect(allowedHeroImage('fixture', ' https://pub-fixture.r2.dev/jobs/a.jpg ')).toBe('https://pub-fixture.r2.dev/jobs/a.jpg');
  });

  it('treats null and blank as no photo, silently', () => {
    const warn = warnings();
    expect(allowedHeroImage('fixture', null)).toBeNull();
    expect(allowedHeroImage('fixture', '  ')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    'http://pub-fixture.r2.dev/a.jpg',
    'https://example.com/a.jpg',
    'https://a.b.r2.dev/a.jpg',
    'https://r2.dev.example.com/a.jpg',
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '/local/a.jpg',
    'not a url',
  ])('drops %s and logs it', (url) => {
    const warn = warnings();
    expect(allowedHeroImage('fixture-img', url)).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('heroImage of "fixture-img" omitted'));
  });
});

describe('findActiveTowns', () => {
  it('lists active towns by name', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { slug: 'fixtureville', name: 'Fixtureville' },
      { slug: 'blank', name: '' },
    ]);
    warnings();
    expect(await findActiveTowns({ serviceArea: { findMany } } as never)).toEqual([{ slug: 'fixtureville', name: 'Fixtureville' }]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isActive: true } }));
  });
});
