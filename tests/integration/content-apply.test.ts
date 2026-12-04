import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { syncContent } from '../../prisma/content-apply';
import { parseContent, type ContentFile } from '../../prisma/content-schema';
import { canWriteToDatabase } from './local-db';

// The content loader's database work against the real LOCAL database, inside
// transactions that are always rolled back: the dev data is left as it was.

const parsed = parseContent(JSON.parse(readFileSync(join(__dirname, '..', '..', 'content', 'demo.json'), 'utf8')));
if (!parsed.ok) throw new Error(parsed.problems.join('; '));
const demo: ContentFile = parsed.content;

async function db() {
  return (await import('@/lib/prisma')).prisma;
}
class Rollback extends Error {}
type Tx = Parameters<Parameters<Awaited<ReturnType<typeof db>>['$transaction']>[0]>[0];

/** Runs `body` on empty content tables (leads kept) inside a transaction that is rolled back. */
async function inRolledBackTransaction(body: (tx: Tx) => Promise<void>) {
  const prisma = await db();
  await expect(
    prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`LOCK TABLE "BusinessProfile", "Service", "ServiceArea", "QuoteRequest", "LeadPhoto" IN EXCLUSIVE MODE`;
        await tx.businessProfile.deleteMany();
        await tx.service.deleteMany(); // leads keep their row (serviceId set null)
        await tx.serviceArea.deleteMany();
        await body(tx);
        throw new Rollback();
      },
      { timeout: 30_000 },
    ),
  ).rejects.toBeInstanceOf(Rollback);
}

const counts = (r: Extract<Awaited<ReturnType<typeof syncContent>>, { ok: true }>) =>
  r.tables.map((t) => [t.table, t.created.length, t.updated.length, t.unchanged.length]);

describe.skipIf(!canWriteToDatabase())('content loader (database)', () => {
  afterAll(async () => {
    await (await db()).$disconnect();
  });

  it('dry run reports what would be created and writes nothing', async () => {
    await inRolledBackTransaction(async (tx) => {
      const result = await syncContent(tx, demo, { write: false });
      expect(result.ok && counts(result)).toEqual([
        ['BusinessProfile', 1, 0, 0],
        ['Service', 6, 0, 0],
        ['ServiceArea', 8, 0, 0],
      ]);
      expect(await tx.businessProfile.count()).toBe(0);
      expect(await tx.service.count()).toBe(0);
      expect(await tx.serviceArea.count()).toBe(0);
    });
  });

  it('apply writes the profile, six services and eight active towns; a second run reports no changes', async () => {
    await inRolledBackTransaction(async (tx) => {
      const first = await syncContent(tx, demo, { write: true });
      expect(first.ok && counts(first)).toEqual([
        ['BusinessProfile', 1, 0, 0],
        ['Service', 6, 0, 0],
        ['ServiceArea', 8, 0, 0],
      ]);
      expect(await tx.businessProfile.count()).toBe(1);
      expect(await tx.service.count({ where: { isActive: true } })).toBe(6);
      expect(await tx.serviceArea.count({ where: { isActive: true } })).toBe(8);
      expect((await tx.businessProfile.findFirstOrThrow()).name).toBe('Junk Fleet');

      const second = await syncContent(tx, demo, { write: true });
      expect(second.ok && counts(second)).toEqual([
        ['BusinessProfile', 0, 0, 1],
        ['Service', 0, 0, 6],
        ['ServiceArea', 0, 0, 8],
      ]);
      const dry = await syncContent(tx, demo, { write: false });
      expect(dry.ok && dry.tables.every((t) => t.created.length === 0 && t.updated.length === 0)).toBe(true);
    });
  });

  it('updates only what changed, by slug and by the single profile, keeping row ids', async () => {
    await inRolledBackTransaction(async (tx) => {
      await syncContent(tx, demo, { write: true });
      const before = await tx.service.findUniqueOrThrow({ where: { slug: 'yard-waste-removal' } });
      const changed: ContentFile = structuredClone(demo);
      changed.businessProfile.name = 'Junk Fleet Boston';
      changed.services[5].shortDescription = 'Changed short description.';
      const result = await syncContent(tx, changed, { write: true });
      expect(result.ok && counts(result)).toEqual([
        ['BusinessProfile', 0, 1, 0],
        ['Service', 0, 1, 5],
        ['ServiceArea', 0, 0, 8],
      ]);
      expect(result.ok && result.tables[1].updated[0]).toBe('yard-waste-removal (shortDescription)');
      const after = await tx.service.findUniqueOrThrow({ where: { slug: 'yard-waste-removal' } });
      expect(after.id).toBe(before.id);
      expect(after.shortDescription).toBe('Changed short description.');
      expect(await tx.businessProfile.count()).toBe(1);
    });
  });

  it('never deletes: a service or town missing from the file stays', async () => {
    await inRolledBackTransaction(async (tx) => {
      await syncContent(tx, demo, { write: true });
      const smaller: ContentFile = structuredClone(demo);
      smaller.services = smaller.services.slice(0, 2);
      smaller.serviceAreas = smaller.serviceAreas.slice(0, 1);
      await syncContent(tx, smaller, { write: true });
      expect(await tx.service.count()).toBe(6);
      expect(await tx.serviceArea.count()).toBe(8);
    });
  });

  it('leaves quote requests and their photos untouched, and keeps a lead linked to an updated service', async () => {
    await inRolledBackTransaction(async (tx) => {
      await syncContent(tx, demo, { write: true });
      const leadsBefore = await tx.quoteRequest.count();
      const photosBefore = await tx.leadPhoto.count();
      const service = await tx.service.findUniqueOrThrow({ where: { slug: 'yard-waste-removal' } });
      const lead = await tx.quoteRequest.create({ data: { name: 'Test Lead', phone: '617-555-0100', zip: '02108', serviceId: service.id } });
      await tx.leadPhoto.create({ data: { leadId: lead.id, url: 'https://x.r2.dev/a.jpg', storageKey: 'content-test-key' } });
      const leadBefore = await tx.quoteRequest.findUniqueOrThrow({ where: { id: lead.id } });

      const changed: ContentFile = structuredClone(demo);
      changed.services[5].name = 'Yard waste and brush removal';
      await syncContent(tx, changed, { write: true });

      expect(await tx.quoteRequest.count()).toBe(leadsBefore + 1);
      expect(await tx.leadPhoto.count()).toBe(photosBefore + 1);
      expect(await tx.quoteRequest.findUniqueOrThrow({ where: { id: lead.id } })).toEqual(leadBefore);
    });
  });

  it('refuses, writing nothing, when the database holds more than one BusinessProfile', async () => {
    await inRolledBackTransaction(async (tx) => {
      const { name, phone, email, address, city, state, zip, hours } = demo.businessProfile;
      const row = { name, phone, email, address, city, state, zip, hours };
      await tx.businessProfile.create({ data: row });
      await tx.businessProfile.create({ data: { ...row, name: 'Second' } });
      const result = await syncContent(tx, demo, { write: true });
      expect(result).toMatchObject({ ok: false });
      expect(await tx.service.count()).toBe(0);
    });
  });
});
