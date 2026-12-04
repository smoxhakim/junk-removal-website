import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseContent } from '../../prisma/content-schema';
import { DRAFT_SERVICE_COPY, PLACEHOLDER_SERVICE_AREAS, SEED_SERVICES, seedBusinessProfile } from '../../prisma/seed-data';
import { isDemoBusiness } from '../../src/lib/demo-data';

const demoJson = JSON.parse(readFileSync(join(__dirname, '..', '..', 'content', 'demo.json'), 'utf8'));
const clone = () => structuredClone(demoJson);

describe('content/demo.json', () => {
  it('is valid, marked demo, and holds the fictional business, six services and the placeholder towns', () => {
    const parsed = parseContent(demoJson);
    expect(parsed.ok).toBe(true);
    expect(demoJson.demo).toBe(true);
    expect(demoJson.businessProfile.name).toBe('Junk Fleet');
    expect(isDemoBusiness(demoJson.businessProfile)).toBe(true);
    expect(demoJson.services).toHaveLength(6);
    expect(demoJson.serviceAreas).toHaveLength(PLACEHOLDER_SERVICE_AREAS.length);
  });

  it('carries the same values as the dev seed (one source of fictional data)', () => {
    const { businessProfile, services, serviceAreas } = demoJson;
    expect(businessProfile).toMatchObject({
      name: seedBusinessProfile.name,
      phone: seedBusinessProfile.phone,
      email: seedBusinessProfile.email,
      address: seedBusinessProfile.address,
      hours: seedBusinessProfile.hours,
    });
    expect(services.map((s: { slug: string }) => s.slug)).toEqual(SEED_SERVICES.map((s) => s.slug));
    for (const s of services) {
      expect(s.longDescription).toBe(DRAFT_SERVICE_COPY[s.slug as keyof typeof DRAFT_SERVICE_COPY].longDescription);
    }
    expect(serviceAreas.map((a: { slug: string }) => a.slug)).toEqual(PLACEHOLDER_SERVICE_AREAS.map((a) => a.slug));
  });
});

describe('content schema', () => {
  it('rejects unknown fields and names each with its path', () => {
    const bad = clone();
    bad.businessProfile.phoneNumber = '1';
    bad.services[2].colour = 'red';
    bad.extra = true;
    const result = parseContent(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const text = result.problems.join('\n');
      expect(text).toContain('businessProfile');
      expect(text).toContain('services[2]');
      expect(text).toMatch(/phoneNumber|colour|extra/);
      expect(result.problems.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('reports every problem with its path', () => {
    const bad = clone();
    bad.businessProfile.state = 'Massachusetts';
    bad.businessProfile.hours.mon = { open: '18:00', close: '08:00' };
    bad.services[0].slug = 'Not A Slug';
    bad.services[1].processSteps = [];
    bad.serviceAreas[0].zipCodes = ['1234'];
    const result = parseContent(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.problems.map((p) => p.split(':')[0]);
      expect(paths).toEqual(
        expect.arrayContaining(['businessProfile.state', 'businessProfile.hours.mon', 'services[0].slug', 'services[1].processSteps', 'serviceAreas[0].zipCodes[0]']),
      );
    }
  });

  it('rejects duplicate slugs', () => {
    const bad = clone();
    bad.services[1].slug = bad.services[0].slug;
    const result = parseContent(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.join('\n')).toContain('services[1].slug: duplicate slug');
  });

  it('refuses demo values in a file that is not marked demo', () => {
    const bad = clone();
    delete bad.demo;
    const result = parseContent(bad);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.problems.map((p) => p.split(':')[0]);
      expect(paths).toEqual(expect.arrayContaining(['businessProfile.phone', 'businessProfile.email', 'businessProfile.address']));
    }
  });

  it('accepts a real-looking site file without the demo flag', () => {
    const real = clone();
    delete real.demo;
    Object.assign(real.businessProfile, { phone: '617-867-5309', email: 'office@fleet.test', address: '1 Main Street' });
    expect(parseContent(real).ok).toBe(true);
  });
});
