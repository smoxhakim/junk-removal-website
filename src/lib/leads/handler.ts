import { leadFieldErrors, leadSchema, type LeadInput } from '@/lib/validations/lead';
import type { RateLimitResult } from './rate-limit';
import type { StoredLead } from './store';

// POST /api/leads, built from its dependencies so tests can run it without a
// network (src/app/api/leads/route.ts wires the real ones).
//
// Order: same-origin check, JSON content type, body size, rate limit, JSON
// parse, honeypot, validation, store, owner email. Success is returned only
// once the row is stored; a failed email is logged and the visitor still gets
// success, because the lead is safe in the database.
//
// Logs never hold names, phones, emails, addresses or descriptions: only lead
// ids, error names and codes.

export const MAX_LEAD_BODY_BYTES = 16 * 1024;

export type LeadsDeps = {
  rateLimit: (ip: string) => Promise<RateLimitResult>;
  clientIp: (headers: Headers) => string;
  store: (input: LeadInput) => Promise<StoredLead>;
  notify: (input: LeadInput, lead: StoredLead) => Promise<boolean>;
};

export type LeadResponseBody =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const NO_STORE = { 'Cache-Control': 'no-store' };

function json(body: LeadResponseBody, status: number, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/**
 * Browsers send Origin on every cross-site POST (and on same-origin fetch POSTs);
 * it must name this host. Without Origin (some proxies strip it) the browser's
 * own Sec-Fetch-Site must say same-origin; a request with neither is refused.
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;
  if (!origin) return fetchSite === 'same-origin';
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const hosts = new Set<string>();
  const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  if (forwarded) hosts.add(forwarded);
  const host = request.headers.get('host');
  if (host) hosts.add(host);
  try {
    hosts.add(new URL(request.url).host);
  } catch {
    // ignore
  }
  return hosts.has(originHost);
}

/** Reads at most `max` bytes; null when the body is larger. */
async function readBody(request: Request, max: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

const CALL_INSTEAD = 'Please call us instead, or try again in a few minutes.';

export function createLeadsHandler(deps: LeadsDeps) {
  return async function POST(request: Request): Promise<Response> {
    if (!isSameOrigin(request)) {
      console.warn('[leads] refused: not a same-origin request');
      return json({ ok: false, error: 'Quote requests must be sent from this website.' }, 403);
    }

    const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    if (contentType !== 'application/json') {
      return json({ ok: false, error: 'Send the quote request as JSON.' }, 415);
    }

    const declared = Number(request.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_LEAD_BODY_BYTES) {
      return json({ ok: false, error: 'This request is too large.' }, 413);
    }

    let limit: RateLimitResult;
    try {
      limit = await deps.rateLimit(deps.clientIp(request.headers));
    } catch (error) {
      // Fail open, like the limiter itself: a lost lead costs more than a missed limit.
      console.error(`[leads] rate limit check failed; request allowed: ${error instanceof Error ? error.name : 'unknown error'}`);
      limit = { ok: true };
    }
    if (!limit.ok) {
      const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
      return json(
        {
          ok: false,
          error: `Too many quote requests from this connection. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or call us.`,
        },
        429,
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
    }

    const raw = await readBody(request, MAX_LEAD_BODY_BYTES);
    if (raw === null) {
      return json({ ok: false, error: 'This request is too large.' }, 413);
    }

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'The quote request could not be read.' }, 400);
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return json({ ok: false, error: 'The quote request could not be read.' }, 400);
    }

    // Honeypot: a person never sees the field. Answer like a success, keep nothing.
    const honeypot = (body as Record<string, unknown>).website;
    if (honeypot !== undefined && honeypot !== null && honeypot !== '') {
      console.warn('[leads] honeypot filled: nothing stored or sent');
      // Same status as a stored lead, so a bot cannot tell it was caught.
      return json({ ok: true }, 201);
    }

    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = leadFieldErrors(parsed.error);
      // No field the visitor can fix (e.g. an outdated page sent an old field): ask for a reload.
      const error = Object.keys(fieldErrors).length
        ? 'Check the highlighted fields.'
        : 'The form on this page is out of date. Please reload the page and try again, or call us.';
      return json({ ok: false, error, fieldErrors }, 400);
    }

    let lead: StoredLead;
    try {
      lead = await deps.store(parsed.data);
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      console.error(
        `[leads] lead NOT stored: ${error instanceof Error ? error.name : 'unknown error'}${typeof code === 'string' ? ` (${code})` : ''}`,
      );
      return json({ ok: false, error: `We could not save your request. ${CALL_INSTEAD}` }, 503);
    }
    console.info(`[leads] stored lead ${lead.id}`);

    // The lead is stored: from here on the visitor gets success.
    try {
      await deps.notify(parsed.data, lead);
    } catch (error) {
      console.error(`[leads] owner email failed for lead ${lead.id}: ${error instanceof Error ? error.name : 'unknown error'}`);
    }

    return json({ ok: true }, 201);
  };
}
