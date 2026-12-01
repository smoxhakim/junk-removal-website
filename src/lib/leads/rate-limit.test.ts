import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Upstash is mocked: no real Redis is ever contacted.
const upstash = vi.hoisted(() => ({
  results: [] as Array<{ success: boolean; reset: number; reason?: string } | Error>,
  keys: [] as string[],
  configs: [] as unknown[],
  redisThrows: false,
}));
vi.mock('@upstash/redis', () => ({
  Redis: class {
    constructor() {
      if (upstash.redisThrows) throw new TypeError('invalid url');
    }
  },
}));
vi.mock('@upstash/ratelimit', () => {
  class Ratelimit {
    static slidingWindow = (requests: number, window: string) => ({ requests, window });
    constructor(config: unknown) {
      upstash.configs.push(config);
    }
    async limit(key: string) {
      upstash.keys.push(key);
      const next = upstash.results.shift() ?? { success: true, reset: 0 };
      if (next instanceof Error) throw next;
      return next;
    }
  }
  return { Ratelimit };
});

const { checkLeadRateLimit, clientIp, LEAD_RATE_LIMITS, resetRateLimiters } = await import('./rate-limit');

let errors: string[];
beforeEach(() => {
  upstash.results = [];
  upstash.keys = [];
  upstash.configs = [];
  upstash.redisThrows = false;
  resetRateLimiters();
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://fixture.upstash.invalid');
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'fixture-token');
  errors = [];
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => void errors.push(args.join(' ')));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('checkLeadRateLimit', () => {
  it('uses 5 per 10 minutes and 20 per 24 hours, with a short timeout', async () => {
    expect(LEAD_RATE_LIMITS.map(({ requests, window }) => `${requests}/${window}`)).toEqual(['5/10 m', '20/24 h']);
    await checkLeadRateLimit('203.0.113.7');
    expect(upstash.configs).toHaveLength(2);
    expect(upstash.configs[0]).toMatchObject({ limiter: { requests: 5, window: '10 m' }, timeout: 1500 });
  });

  it('allows a request both windows allow', async () => {
    expect(await checkLeadRateLimit('203.0.113.7')).toEqual({ ok: true });
  });

  it('blocks when either window is used up, with seconds until the later reset', async () => {
    const now = Date.now();
    upstash.results = [
      { success: true, reset: now + 1000 },
      { success: false, reset: now + 90_500 },
    ];
    const result = await checkLeadRateLimit('203.0.113.7');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(90);
  });

  it('does not count the 24-hour window while the 10-minute window blocks', async () => {
    upstash.results = [{ success: false, reset: Date.now() + 60_000 }];
    expect((await checkLeadRateLimit('203.0.113.7')).ok).toBe(false);
    expect(upstash.keys).toHaveLength(1);
  });

  it('fails open and logs when the Upstash client cannot be created (bad URL)', async () => {
    upstash.redisThrows = true;
    expect(await checkLeadRateLimit('203.0.113.7')).toEqual({ ok: true });
    expect(errors.some((line) => line.includes('request allowed'))).toBe(true);
  });

  it('never sends the raw IP to Redis', async () => {
    await checkLeadRateLimit('203.0.113.7');
    expect(upstash.keys).toHaveLength(2);
    for (const key of upstash.keys) {
      expect(key).not.toContain('203.0.113.7');
      expect(key).toMatch(/^[0-9a-f]{32}$/);
    }
  });

  it('fails open and logs when Upstash is unreachable', async () => {
    upstash.results = [new TypeError('fetch failed')];
    expect(await checkLeadRateLimit('203.0.113.7')).toEqual({ ok: true });
    expect(errors.some((line) => line.includes('rate limit check failed') && line.includes('request allowed'))).toBe(true);
  });

  it('fails open and logs when Upstash times out', async () => {
    upstash.results = [
      { success: true, reset: 0, reason: 'timeout' },
      { success: true, reset: 0, reason: 'timeout' },
    ];
    expect(await checkLeadRateLimit('203.0.113.7')).toEqual({ ok: true });
    expect(errors.some((line) => line.includes('timed out'))).toBe(true);
  });

  it('fails open and logs when Upstash is not configured', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    resetRateLimiters();
    expect(await checkLeadRateLimit('203.0.113.7')).toEqual({ ok: true });
    expect(upstash.keys).toHaveLength(0);
    expect(errors.some((line) => line.includes('not set'))).toBe(true);
  });
});

describe('clientIp', () => {
  it('prefers x-real-ip, then the first x-forwarded-for entry, else "unknown"', () => {
    expect(clientIp(new Headers({ 'x-real-ip': '203.0.113.1', 'x-forwarded-for': '198.51.100.2' }))).toBe('203.0.113.1');
    expect(clientIp(new Headers({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' }))).toBe('198.51.100.2');
    expect(clientIp(new Headers())).toBe('unknown');
  });
});
