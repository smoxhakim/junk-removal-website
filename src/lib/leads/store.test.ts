import { afterEach, describe, expect, it, vi } from 'vitest';
import { leadSource, storeLead } from './store';

// leadSource branches, and storeLead with a stand-in database (the real
// queries are covered in tests/integration/leads.test.ts).

describe('leadSource', () => {
  it.each([
    [{ utm_source: 'GMB' }, 'gbp'],
    [{ utm_source: 'google_business' }, 'gbp'],
    [{ utm_medium: 'gbp' }, 'gbp'],
    [{ utm_medium: 'CPC' }, 'ads'],
    [{ utm_medium: 'paid_social' }, 'ads'],
    [{ utm_medium: 'display' }, 'ads'],
    [{ utm_medium: 'Postcard' }, 'direct_mail'],
    [{ utm_medium: 'print' }, 'direct_mail'],
    [{ utm_medium: 'referral' }, 'referral'],
    [{ utm_medium: 'organic' }, 'organic'],
    [{ utm_medium: 'email' }, 'direct'],
    [{}, 'direct'],
  ] as const)('%j -> %s', (utm, expected) => {
    expect(leadSource(utm)).toBe(expected);
  });
});

describe('storeLead', () => {
  afterEach(() => vi.restoreAllMocks());

  it('stores the lead without service and town when those lookups fail, and logs no personal data', async () => {
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => void errors.push(args.join(' ')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const create = vi.fn(async () => ({ id: 'lead-1', createdAt: new Date(0) }));
    const failing = { findFirst: vi.fn(async () => Promise.reject(new Error('timeout'))) };
    const lead = await storeLead(
      { service: failing, serviceArea: failing, quoteRequest: { create } } as unknown as Parameters<typeof storeLead>[0],
      { name: 'Fixture Person', phone: '617-555-0123', zip: '02139', service: 'fixture-hauling' },
    );
    expect(lead).toEqual({ id: 'lead-1', createdAt: new Date(0), serviceName: null, townName: null });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]).toMatchObject([{ data: { serviceId: null, locationId: null, status: 'new' } }]);
    expect(errors.some((line) => line.includes('service lookup failed'))).toBe(true);
    expect(errors.some((line) => line.includes('town lookup failed'))).toBe(true);
    expect(errors.join('\n')).not.toMatch(/Fixture Person|617-555-0123/);
  });
});
