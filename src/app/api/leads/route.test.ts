import { describe, expect, it, vi } from 'vitest';

// The route only wires the real dependencies into src/lib/leads/handler.ts
// (tested there and in tests/integration/leads.test.ts). Here: nothing is
// touched for a request the handler turns away first.
const touched = vi.hoisted(() => ({ db: 0, limiter: 0, email: 0 }));
vi.mock('@/lib/prisma', () => ({ prisma: new Proxy({}, { get: () => void touched.db++ }) }));
vi.mock('@/lib/leads/rate-limit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/leads/rate-limit')>()),
  checkLeadRateLimit: async () => {
    touched.limiter++;
    return { ok: true };
  },
}));
vi.mock('@/lib/leads/notify', () => ({ sendLeadNotification: async () => void touched.email++ }));

const route = await import('./route');

describe('POST /api/leads route', () => {
  it('runs on Node, never cached', () => {
    expect(route.runtime).toBe('nodejs');
    expect(route.dynamic).toBe('force-dynamic');
  });

  it('turns away a cross-origin request before the limiter, database or email', async () => {
    const response = await route.POST(
      new Request('http://localhost:3000/api/leads', {
        method: 'POST',
        headers: { origin: 'https://evil.example', host: 'localhost:3000', 'content-type': 'application/json' },
        body: '{}',
      }),
    );
    expect(response.status).toBe(403);
    expect(touched).toEqual({ db: 0, limiter: 0, email: 0 });
  });
});
