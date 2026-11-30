import { describe, expect, it, vi } from 'vitest';
import { findActiveServices, getActiveServices } from './navigation';
import { SERVICE_PAGES_LIVE } from './site';

const findMany = vi.hoisted(() => vi.fn());
vi.mock('@/lib/prisma', () => ({ prisma: { service: { findMany } } }));

describe('findActiveServices', () => {
  it('lists only active services, linking to their pages', async () => {
    const query = vi.fn().mockResolvedValue([{ slug: 'fixture-cleanouts', name: 'Fixture cleanouts' }]);
    expect(await findActiveServices({ service: { findMany: query } } as never)).toEqual([
      { href: '/services/fixture-cleanouts', label: 'Fixture cleanouts' },
    ]);
    expect(query).toHaveBeenCalledWith(expect.objectContaining({ where: { isActive: true } }));
  });

  it('returns an empty list when no service is active (the menu is then hidden)', async () => {
    const query = vi.fn().mockResolvedValue([]);
    expect(await findActiveServices({ service: { findMany: query } } as never)).toEqual([]);
  });
});

describe('getActiveServices before service pages exist', () => {
  it('returns no links and runs no query while SERVICE_PAGES_LIVE is false', async () => {
    // Task 5 flips SERVICE_PAGES_LIVE and replaces this test with the live behaviour.
    expect(SERVICE_PAGES_LIVE).toBe(false);
    findMany.mockResolvedValue([{ slug: 'fixture-cleanouts', name: 'Fixture cleanouts' }]);
    expect(await getActiveServices()).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });
});
