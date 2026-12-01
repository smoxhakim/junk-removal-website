import { afterEach, describe, expect, it, vi } from 'vitest';
import { findActiveTowns } from './service-areas';
import { findServiceSummaries } from './services';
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
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
    );
  });

  it('returns no contact and no facts without a row', async () => {
    warnings();
    const findFirst = vi.fn().mockResolvedValue(null);
    expect(await findProfileSnapshot({ businessProfile: { findFirst } } as never)).toEqual({ contact: null, facts: NO_TRUST_FACTS });
  });
});

describe('findServiceSummaries', () => {
  it('lists active services by name with their short description', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { slug: 'fixture-a', name: 'Fixture A ', shortDescription: ' Fixture description. ' },
      { slug: 'fixture-b', name: 'Fixture B', shortDescription: '  ' },
    ]);
    expect(await findServiceSummaries({ service: { findMany } } as never)).toEqual([
      { slug: 'fixture-a', name: 'Fixture A', description: 'Fixture description.' },
      { slug: 'fixture-b', name: 'Fixture B', description: null },
    ]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isActive: true } }));
  });

  it('skips a service with a blank name and logs it', async () => {
    const warn = warnings();
    const findMany = vi.fn().mockResolvedValue([{ slug: 'fixture-blank', name: ' ', shortDescription: 'x' }]);
    expect(await findServiceSummaries({ service: { findMany } } as never)).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"fixture-blank" omitted'));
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
