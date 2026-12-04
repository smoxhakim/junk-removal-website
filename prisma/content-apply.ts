// The database work of `npm run content:apply` (prisma/content-cli.ts), run in
// one transaction. Dry run and apply share one comparison, so a dry run
// reports exactly what an apply would write and a second apply reports no
// changes.
//
// Touches BusinessProfile, Service and ServiceArea only: it upserts the single
// BusinessProfile and upserts services and areas by slug. It never deletes a
// row (a service or town missing from the file stays), and never reads or
// writes QuoteRequest or LeadPhoto. Updating a service keeps its id, so its
// leads stay linked.
import { Prisma } from '../src/generated/prisma/client';
import type { ContentFile } from './content-schema';

export type TableReport = { table: 'BusinessProfile' | 'Service' | 'ServiceArea'; created: string[]; updated: string[]; unchanged: string[] };
export type ContentResult = { ok: true; tables: TableReport[] } | { ok: false; reason: string };

type Json = Prisma.InputJsonValue;
type Row = Record<string, unknown>;

// Canonical JSON, so key order in a jsonb column never counts as a change.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Row)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/** Fields of `desired` whose stored value differs (undefined = not in the file = left alone). */
function changedFields(existing: Row, desired: Row): string[] {
  return Object.keys(desired).filter((key) => desired[key] !== undefined && canonical(existing[key]) !== canonical(desired[key]));
}

function dropUndefined(values: Row): Row {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined));
}

export async function syncContent(
  tx: Prisma.TransactionClient,
  content: ContentFile,
  options: { write: boolean },
): Promise<ContentResult> {
  const { write } = options;

  // ── BusinessProfile: exactly one row ──
  const profileCount = await tx.businessProfile.count();
  if (profileCount > 1) {
    return {
      ok: false,
      reason: `the database has ${profileCount} BusinessProfile rows; the content file describes exactly one. Nothing was written.`,
    };
  }
  const profileReport: TableReport = { table: 'BusinessProfile', created: [], updated: [], unchanged: [] };
  const profile = content.businessProfile;
  const profileValues: Row = { ...profile };
  const existingProfile = await tx.businessProfile.findFirst();
  if (!existingProfile) {
    profileReport.created.push(profile.name);
    if (write) {
      await tx.businessProfile.create({ data: dropUndefined(profileValues) as Prisma.BusinessProfileCreateInput });
    }
  } else {
    const changed = changedFields(existingProfile as Row, profileValues);
    if (changed.length === 0) profileReport.unchanged.push(profile.name);
    else {
      profileReport.updated.push(`${profile.name} (${changed.join(', ')})`);
      if (write) {
        await tx.businessProfile.update({
          where: { id: existingProfile.id },
          data: dropUndefined(Object.fromEntries(changed.map((k) => [k, profileValues[k]]))) as Prisma.BusinessProfileUpdateInput,
        });
      }
    }
  }

  // ── Services, by slug ──
  const serviceReport: TableReport = { table: 'Service', created: [], updated: [], unchanged: [] };
  for (const service of content.services) {
    const values: Row = { ...service, processSteps: service.processSteps as Json };
    const existing = await tx.service.findUnique({ where: { slug: service.slug } });
    if (!existing) {
      serviceReport.created.push(service.slug);
      if (write) await tx.service.create({ data: { isActive: true, ...dropUndefined(values) } as Prisma.ServiceCreateInput });
      continue;
    }
    const changed = changedFields(existing as Row, values);
    if (changed.length === 0) serviceReport.unchanged.push(service.slug);
    else {
      serviceReport.updated.push(`${service.slug} (${changed.join(', ')})`);
      if (write) {
        await tx.service.update({
          where: { slug: service.slug },
          data: dropUndefined(Object.fromEntries(changed.map((k) => [k, values[k]]))) as Prisma.ServiceUpdateInput,
        });
      }
    }
  }

  // ── Service areas, by slug ──
  const areaReport: TableReport = { table: 'ServiceArea', created: [], updated: [], unchanged: [] };
  for (const area of content.serviceAreas) {
    const values: Row = { ...area };
    const existing = await tx.serviceArea.findUnique({ where: { slug: area.slug } });
    if (!existing) {
      areaReport.created.push(area.slug);
      if (write) await tx.serviceArea.create({ data: { isActive: true, ...dropUndefined(values) } as Prisma.ServiceAreaCreateInput });
      continue;
    }
    const changed = changedFields(existing as Row, values);
    if (changed.length === 0) areaReport.unchanged.push(area.slug);
    else {
      areaReport.updated.push(`${area.slug} (${changed.join(', ')})`);
      if (write) {
        await tx.serviceArea.update({
          where: { slug: area.slug },
          data: dropUndefined(Object.fromEntries(changed.map((k) => [k, values[k]]))) as Prisma.ServiceAreaUpdateInput,
        });
      }
    }
  }

  return { ok: true, tables: [profileReport, serviceReport, areaReport] };
}
