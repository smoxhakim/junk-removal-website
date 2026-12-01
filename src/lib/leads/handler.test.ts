import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLeadsHandler, MAX_LEAD_BODY_BYTES, type LeadsDeps } from './handler';
import type { StoredLead } from './store';

// The handler with stand-in dependencies: no database, Redis or email.
// Fictional values: 555-01xx numbers and example.com are reserved for examples.

const PERSONAL = ['Fixture Person', '617-555-0123', 'fixture@example.com', '1 Fixture Way', 'Old couch'];
const valid = {
  name: 'Fixture Person',
  phone: '617-555-0123',
  zip: '02139',
  email: 'fixture@example.com',
  address: '1 Fixture Way',
  description: 'Old couch',
  website: '',
};
const stored: StoredLead = { id: 'lead-1', createdAt: new Date(0), serviceName: null, townName: null };

const deps = {
  rateLimit: vi.fn<LeadsDeps['rateLimit']>(),
  clientIp: vi.fn<LeadsDeps['clientIp']>(),
  store: vi.fn<LeadsDeps['store']>(),
  notify: vi.fn<LeadsDeps['notify']>(),
};
let logs: string[];

beforeEach(() => {
  deps.rateLimit.mockReset().mockResolvedValue({ ok: true });
  deps.clientIp.mockReset().mockReturnValue('203.0.113.7');
  deps.store.mockReset().mockResolvedValue(stored);
  deps.notify.mockReset().mockResolvedValue(true);
  logs = [];
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => void logs.push(args.join(' ')));
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

function request(body: unknown, headers: Record<string, string> = {}) {
  const all: Record<string, string> = {
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
    'sec-fetch-site': 'same-origin',
    'content-type': 'application/json',
    ...headers,
  };
  // An empty value means "header absent".
  for (const key of Object.keys(all)) if (all[key] === '') delete all[key];
  return new Request('http://localhost:3000/api/leads', {
    method: 'POST',
    headers: all,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const post = (req: Request) => createLeadsHandler(deps)(req);
const expectNoPersonalDataLogged = () => {
  for (const line of logs) for (const value of PERSONAL) expect(line).not.toContain(value);
};

describe('POST /api/leads handler', () => {
  it('stores a valid lead once, then emails the owner, and answers 201 success (not cached)', async () => {
    const response = await post(request(valid));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(deps.store).toHaveBeenCalledTimes(1);
    expect(deps.store.mock.calls[0][0]).toMatchObject({ name: 'Fixture Person', zip: '02139' });
    expect(deps.notify).toHaveBeenCalledTimes(1);
    expect(deps.notify.mock.calls[0][1]).toBe(stored);
    expect(deps.store.mock.invocationCallOrder[0]).toBeLessThan(deps.notify.mock.invocationCallOrder[0]);
    expect(logs).toContain('[leads] stored lead lead-1');
    expectNoPersonalDataLogged();
  });

  it('honeypot: answers like a success but stores and sends nothing, logging no personal data', async () => {
    const response = await post(request({ ...valid, website: 'https://spam.example' }));
    expect(response.status).toBe(201); // same as a stored lead, so a bot cannot tell
    expect(await response.json()).toEqual({ ok: true });
    expect(deps.store).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    expect(logs.some((line) => line.includes('honeypot'))).toBe(true);
    expectNoPersonalDataLogged();
  });

  it('honeypot wins even over otherwise invalid data', async () => {
    const response = await post(request({ website: 'x', unknown: true }));
    expect(response.status).toBe(201);
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('rate limited: 429 with Retry-After and a clear message, nothing stored', async () => {
    deps.rateLimit.mockResolvedValueOnce({ ok: false, retryAfterSeconds: 125 });
    const response = await post(request(valid));
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('125');
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.error).toMatch(/try again in 3 minutes/);
    expect(deps.store).not.toHaveBeenCalled();
    expect(deps.rateLimit).toHaveBeenCalledWith('203.0.113.7');
  });

  it('limiter failure: a throwing limiter lets the request through and is logged', async () => {
    deps.rateLimit.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await post(request(valid))).status).toBe(201);
    expect(deps.store).toHaveBeenCalledTimes(1);
    expect(logs.some((line) => line.includes('rate limit check failed') && line.includes('request allowed'))).toBe(true);
  });

  it('a utm value with control characters never costs the lead: it is cleaned, not rejected', async () => {
    const response = await post(request({ ...valid, utm_campaign: 'spring\nsale\u0000', utm_source: '\t' }));
    expect(response.status).toBe(201);
    expect(deps.store.mock.calls[0][0]).toMatchObject({ utm_campaign: 'spring sale' });
    expect(deps.store.mock.calls[0][0].utm_source).toBeUndefined();
  });

  it.each([
    ['text/plain', 'text/plain'],
    ['form data', 'application/x-www-form-urlencoded'],
    ['multipart', 'multipart/form-data; boundary=x'],
  ])('rejects %s with 415', async (_name, contentType) => {
    const response = await post(request(valid, { 'content-type': contentType }));
    expect(response.status).toBe(415);
    expect(deps.rateLimit).not.toHaveBeenCalled();
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('accepts application/json with a charset', async () => {
    expect((await post(request(valid, { 'content-type': 'application/json; charset=utf-8' }))).status).toBe(201);
  });

  it('rejects an oversized body by its declared length (413) before rate limiting or reading it', async () => {
    const response = await post(request(valid, { 'content-length': String(MAX_LEAD_BODY_BYTES + 1) }));
    expect(response.status).toBe(413);
    expect(deps.rateLimit).not.toHaveBeenCalled();
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('rejects an oversized body without a declared length (413)', async () => {
    const big = JSON.stringify({ ...valid, description: 'x'.repeat(MAX_LEAD_BODY_BYTES) });
    const response = await post(request(big));
    expect(response.status).toBe(413);
    expect(deps.store).not.toHaveBeenCalled();
  });

  it.each([
    ['another site', { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' }],
    ['another site without fetch metadata', { origin: 'https://evil.example', 'sec-fetch-site': '' }],
    ['a same-site subdomain', { 'sec-fetch-site': 'same-site' }],
    ['no Origin header and no fetch metadata', { origin: '', 'sec-fetch-site': '' }],
    ['no Origin header from another site', { origin: '', 'sec-fetch-site': 'cross-site' }],
    ['an opaque Origin', { origin: 'null' }],
  ])('rejects a request from %s with 403', async (_name, headers) => {
    const response = await post(request(valid, headers));
    expect(response.status).toBe(403);
    expect(deps.rateLimit).not.toHaveBeenCalled();
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('accepts a request whose Origin was stripped when the browser says same-origin', async () => {
    expect((await post(request(valid, { origin: '' }))).status).toBe(201);
  });

  it('logs a refused request without personal data', async () => {
    await post(request(valid, { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' }));
    expect(logs).toContain('[leads] refused: not a same-origin request');
    expectNoPersonalDataLogged();
  });

  it('asks for a reload when a 400 has no field the visitor can fix', async () => {
    const response = await post(request({ ...valid, retired_field: 'x' }));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.fieldErrors).toEqual({});
    expect(body.error).toMatch(/reload the page/);
  });

  it('accepts the origin a proxy forwards (x-forwarded-host)', async () => {
    const response = await post(
      request(valid, { host: 'internal:3000', 'x-forwarded-host': 'www.example.com', origin: 'https://www.example.com' }),
    );
    expect(response.status).toBe(201);
  });

  it('rejects malformed JSON and non-object bodies with 400', async () => {
    for (const body of ['{not json', '[]', '"text"', 'null']) {
      expect((await post(request(body))).status).toBe(400);
    }
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('rejects invalid fields with 400 and a message per field', async () => {
    const response = await post(request({ ...valid, zip: '123', phone: '' }));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.fieldErrors).toEqual({ zip: 'Enter a 5-digit ZIP, like 02139.', phone: 'Enter your phone number.' });
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('rejects unknown fields with 400', async () => {
    expect((await post(request({ ...valid, status: 'booked' }))).status).toBe(400);
    expect(deps.store).not.toHaveBeenCalled();
  });

  it('email failure: the lead is stored, the visitor still gets success, and the failure is logged', async () => {
    deps.notify.mockRejectedValueOnce(new Error('fixture@example.com rejected'));
    const response = await post(request(valid));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(logs.some((line) => line.includes('owner email failed for lead lead-1'))).toBe(true);
    expectNoPersonalDataLogged();
  });

  it('email not sent (notify returns false): still success', async () => {
    deps.notify.mockResolvedValueOnce(false);
    expect((await post(request(valid))).status).toBe(201);
  });

  it('database failure: 503 telling the visitor to call, no email, no personal data logged', async () => {
    deps.store.mockRejectedValueOnce(Object.assign(new Error('insert "Fixture Person" failed'), { code: 'P1001' }));
    const response = await post(request(valid));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.error).toMatch(/call us/i);
    expect(deps.notify).not.toHaveBeenCalled();
    expect(logs.some((line) => line.includes('lead NOT stored: Error (P1001)'))).toBe(true);
    expectNoPersonalDataLogged();
  });
});
