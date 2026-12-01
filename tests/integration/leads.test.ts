import 'dotenv/config';
import { afterAll, describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@/generated/prisma/client';
import { createLeadsHandler } from '@/lib/leads/handler';
import { storeLead } from '@/lib/leads/store';
import { canWriteToDatabase } from './local-db';

// POST /api/leads against the real local database, with the limiter and the
// email stubbed (no Redis, no email). Each test runs inside one transaction
// that is always rolled back, so the dev data is left as it was.
// Fictional values: 555-01xx numbers and example.com are reserved for examples.

async function db() {
  return (await import('@/lib/prisma')).prisma;
}

class Rollback extends Error {}
type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

async function inRollback(work: (tx: Tx) => Promise<void>) {
  const prisma = await db();
  await expect(
    prisma.$transaction(
      async (tx) => {
        // No table locks: other test files write these tables in parallel (with
        // their own lock orders), so this file uses its own slugs, ZIPs (0999x)
        // and names, and counts only its own rows.
        await work(tx);
        throw new Rollback();
      },
      { timeout: 20_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

const post = (tx: Tx, body: unknown) => {
  const notify = vi.fn(async () => true);
  const handler = createLeadsHandler({
    rateLimit: async () => ({ ok: true }),
    clientIp: () => '203.0.113.7',
    store: (input) => storeLead(tx, input),
    notify,
  });
  const response = handler(
    new Request('http://localhost:3000/api/leads', {
      method: 'POST',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  return { response, notify };
};

const valid = {
  name: 'Fixture Lead',
  phone: '617-555-0123',
  zip: '09991',
  email: 'fixture@example.com',
  address: '1 Fixture Way',
  service: 'fixture-lead-service',
  description: 'Fixture couch',
  website: '',
  utm_source: 'fixture',
  utm_medium: 'cpc',
  utm_campaign: 'fixture-campaign',
};

describe.skipIf(!canWriteToDatabase())('POST /api/leads (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('stores exactly one row, status new, with service, town (by ZIP), utm values and source', async () => {
    await inRollback(async (tx) => {
      const service = await tx.service.create({
        data: { slug: 'fixture-lead-service', name: 'Fixture lead service', shortDescription: '', longDescription: '', processSteps: [] },
      });
      const town = await tx.serviceArea.create({
        data: { slug: 'fixture-lead-town', name: 'Fixture Lead Town', state: 'MA', zipCodes: ['09991'], isActive: true },
      });
      const { response, notify } = post(tx, { ...valid, zip: '09991-1234' });
      const res = await response;
      expect(res.status).toBe(201);
      expect(await tx.quoteRequest.count({ where: { name: 'Fixture Lead' } })).toBe(1);

      const row = await tx.quoteRequest.findFirstOrThrow({ where: { name: 'Fixture Lead' } });
      expect(row).toMatchObject({
        status: 'new',
        source: 'ads',
        phone: '617-555-0123',
        zip: '09991-1234',
        email: 'fixture@example.com',
        serviceId: service.id,
        locationId: town.id,
        utmSource: 'fixture',
        utmMedium: 'cpc',
        utmCampaign: 'fixture-campaign',
        utmTerm: null,
      });
      expect(notify).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the lead with no service or town when neither matches (unknown slug, inactive service, unlisted ZIP)', async () => {
    await inRollback(async (tx) => {
      await tx.service.create({
        data: { slug: 'fixture-off', name: 'Fixture off', shortDescription: '', longDescription: '', processSteps: [], isActive: false },
      });
      for (const service of ['fixture-unknown', 'fixture-off', '']) {
        const res = await post(tx, { ...valid, name: `Fixture ${service || 'none'}`, service, zip: '09990', utm_source: '', utm_medium: '', utm_campaign: '' }).response;
        expect(res.status).toBe(201);
        const row = await tx.quoteRequest.findFirstOrThrow({ where: { name: `Fixture ${service || 'none'}` } });
        expect(row).toMatchObject({ serviceId: null, locationId: null, source: 'direct', utmSource: null });
      }
    });
  });

  it('matches an inactive listed town when no active town has the ZIP, and prefers an active one when both do', async () => {
    await inRollback(async (tx) => {
      const off = await tx.serviceArea.create({
        data: { slug: 'fixture-off-town', name: 'Fixture Off Town', state: 'MA', zipCodes: ['09992', '09993'] },
      });
      const on = await tx.serviceArea.create({
        data: { slug: 'fixture-on-town', name: 'Fixture On Town', state: 'MA', zipCodes: ['09993'], isActive: true },
      });
      for (const [zip, expected] of [
        ['09992', off.id],
        ['09993', on.id],
      ] as const) {
        const name = `Fixture town ${zip}`;
        expect((await post(tx, { ...valid, name, zip, service: '' }).response).status).toBe(201);
        expect((await tx.quoteRequest.findFirstOrThrow({ where: { name } })).locationId).toBe(expected);
      }
    });
  });

  it('honeypot: stores no row and sends nothing', async () => {
    await inRollback(async (tx) => {
      const { response, notify } = post(tx, { ...valid, website: 'https://spam.example' });
      expect((await response).status).toBe(201);
      expect(await tx.quoteRequest.count({ where: { name: 'Fixture Lead' } })).toBe(0);
      expect(notify).not.toHaveBeenCalled();
    });
  });

  it('invalid input: stores no row', async () => {
    await inRollback(async (tx) => {
      expect((await post(tx, { ...valid, zip: 'nope' }).response).status).toBe(400);
      expect(await tx.quoteRequest.count({ where: { name: 'Fixture Lead' } })).toBe(0);
    });
  });
});
