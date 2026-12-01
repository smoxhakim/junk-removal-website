import { createHash } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Rate limit for POST /api/leads, per client IP, in Upstash Redis.
//
// Two sliding windows, both must allow the request:
// - 5 requests per 10 minutes (a visitor fixing a typo and resending is fine;
//   a script is not),
// - 20 requests per 24 hours (a shared office or household IP still gets
//   through a normal day).
//
// The IP is hashed before it reaches Redis, so no raw IP address is stored
// (pseudonymised, not anonymised: the hash has no secret salt). The 24-hour
// window is counted only for requests the 10-minute window lets through, so
// retries against a full short window do not use up a shared IP's day.
//
// Fail open: when Upstash is not configured, unreachable or slow, the request
// is let through and an error is logged. Losing a real lead is worse than
// missing a limit; the honeypot still applies.

export const LEAD_RATE_LIMITS = [
  { requests: 5, window: '10 m', prefix: 'leads:10m' },
  { requests: 20, window: '24 h', prefix: 'leads:24h' },
] as const;

/** How long to wait for Upstash before letting the request through. */
const TIMEOUT_MS = 1500;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

type Limiter = Pick<Ratelimit, 'limit'>;

let limiters: Limiter[] | null | undefined;

function getLimiters(): Limiter[] | null {
  if (limiters !== undefined) return limiters;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    limiters = null;
    return null;
  }
  const redis = new Redis({ url, token });
  limiters = LEAD_RATE_LIMITS.map(
    ({ requests, window, prefix }) =>
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(requests, window),
        prefix,
        timeout: TIMEOUT_MS,
        analytics: false,
      }),
  );
  return limiters;
}

/** Test hook: forget the cached limiters so changed env values are read again. */
export function resetRateLimiters() {
  limiters = undefined;
}

/** The client IP as Vercel (or another proxy) reports it, or "unknown". */
export function clientIp(headers: Headers): string {
  const real = headers.get('x-real-ip')?.trim();
  if (real) return real;
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'unknown';
}

function ipKey(ip: string) {
  return createHash('sha256').update(`lead-rate-limit:${ip}`).digest('hex').slice(0, 32);
}

export async function checkLeadRateLimit(ip: string): Promise<RateLimitResult> {
  try {
    const active = getLimiters();
    if (!active) {
      console.error('[leads] rate limit off: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set; request allowed');
      return { ok: true };
    }
    const key = ipKey(ip);
    for (const limiter of active) {
      const result = await limiter.limit(key);
      if (result.reason === 'timeout') {
        console.error('[leads] rate limit check timed out (Upstash); request allowed');
        return { ok: true };
      }
      if (!result.success) {
        return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)) };
      }
    }
    return { ok: true };
  } catch (error) {
    console.error(`[leads] rate limit check failed (Upstash unreachable?); request allowed: ${errorName(error)}`);
    return { ok: true };
  }
}

function errorName(error: unknown) {
  return error instanceof Error ? error.name : typeof error;
}
