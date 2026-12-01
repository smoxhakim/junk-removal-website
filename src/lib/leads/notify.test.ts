import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LeadInput } from '@/lib/validations/lead';
import type { StoredLead } from './store';

// Resend is mocked: no real email is ever sent.
const resend = vi.hoisted(() => ({
  sent: [] as Record<string, unknown>[],
  keys: [] as string[],
  next: null as null | { data: null; error: { name: string; message: string } } | Error | 'hang',
}));
vi.mock('resend', () => ({
  Resend: class {
    constructor(key: string) {
      resend.keys.push(key);
    }
    emails = {
      send: async (payload: Record<string, unknown>) => {
        const next = resend.next;
        resend.next = null;
        if (next instanceof Error) throw next;
        if (next === 'hang') return new Promise(() => {});
        resend.sent.push(payload);
        return next ?? { data: { id: 'email-1' }, error: null };
      },
    };
  },
}));

const { buildLeadEmail, DEFAULT_LEAD_FROM_EMAIL, escapeHtml, headerSafe, SEND_TIMEOUT_MS, sendLeadNotification } = await import('./notify');

const lead: StoredLead = {
  id: 'lead-1',
  createdAt: new Date('2026-12-01T15:00:00Z'),
  serviceName: 'Fixture hauling',
  townName: 'Fixtureville, MA',
};
const input: LeadInput = {
  name: 'Fixture <b>Person</b> & "Co"',
  phone: '617-555-0123',
  zip: '02139',
  email: 'fixture@example.com',
  address: "1 Fixture Way <script>alert('x')</script>",
  description: 'Old couch\n<img src=x onerror=alert(1)>',
  utm_source: '<evil>',
};

let errors: string[];
beforeEach(() => {
  resend.sent = [];
  resend.keys = [];
  resend.next = null;
  vi.stubEnv('RESEND_API_KEY', 'fixture-key');
  vi.stubEnv('LEAD_NOTIFICATION_EMAIL', 'owner@example.com');
  vi.stubEnv('LEAD_FROM_EMAIL', '');
  errors = [];
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => void errors.push(args.join(' ')));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('buildLeadEmail', () => {
  it('escapes every visitor value in the HTML', () => {
    const { html } = buildLeadEmail(input, lead);
    expect(html).not.toMatch(/<b>|<script|<img|<evil>/);
    expect(html).toContain('Fixture &lt;b&gt;Person&lt;/b&gt; &amp; &quot;Co&quot;');
    expect(html).toContain('&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('utm_source: &lt;evil&gt;');
  });

  it('has a plain-text part with every field, the matched town and service', () => {
    const { text } = buildLeadEmail(input, lead);
    for (const value of [
      'Name: Fixture <b>Person</b>',
      'Phone: 617-555-0123',
      'ZIP: 02139',
      'Fixtureville, MA',
      'Fixture hauling',
      'Lead ID: lead-1',
      'Old couch',
    ]) {
      expect(text).toContain(value);
    }
  });

  it('sets Reply-To to the customer email only when one was given', () => {
    expect(buildLeadEmail(input, lead).replyTo).toBe('fixture@example.com');
    expect(buildLeadEmail({ ...input, email: undefined }, lead).replyTo).toBeUndefined();
  });

  it('allows no header injection through the name or the email', () => {
    const hostile = {
      ...input,
      name: 'Fixture\r\nBcc: victim@example.com\nX-Evil: 1',
      email: 'a@example.com\r\nBcc: victim@example.com',
    };
    const email = buildLeadEmail(hostile, lead);
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.subject).toBe('New quote request: Fixture Bcc: victim@example.com X-Evil: 1, 02139');
    expect(email.replyTo).toBeUndefined();
    expect(headerSafe('a\u2028b\u0000c')).toBe('a b c');
    // Bidi overrides and isolates cannot reorder the subject in the inbox.
    expect(headerSafe('a\u202eb\u2066c\u2069')).toBe('a b c');
  });

  it('names a submitted service that is no longer active instead of "Not chosen"', () => {
    const { text } = buildLeadEmail({ ...input, service: 'fixture-retired' }, { ...lead, serviceName: null });
    expect(text).toContain('Service: fixture-retired (not an active service)');
    expect(buildLeadEmail({ ...input, service: undefined }, { ...lead, serviceName: null }).text).toContain('Service: Not chosen');
  });

  it('escapeHtml covers the five HTML-special characters', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
  });
});

describe('sendLeadNotification', () => {
  it('sends text and HTML to the owner from the default sender, replying to the customer', async () => {
    expect(await sendLeadNotification(input, lead)).toBe(true);
    expect(resend.sent).toHaveLength(1);
    expect(resend.sent[0]).toMatchObject({
      from: DEFAULT_LEAD_FROM_EMAIL,
      to: ['owner@example.com'],
      replyTo: 'fixture@example.com',
    });
    expect(resend.sent[0].text).toEqual(expect.any(String));
    expect(resend.sent[0].html).toEqual(expect.any(String));
  });

  it('uses LEAD_FROM_EMAIL when set, and leaves Reply-To out without a customer email', async () => {
    vi.stubEnv('LEAD_FROM_EMAIL', 'Quotes <quotes@example.com>');
    await sendLeadNotification({ ...input, email: undefined }, lead);
    expect(resend.sent[0].from).toBe('Quotes <quotes@example.com>');
    expect(resend.sent[0]).not.toHaveProperty('replyTo');
  });

  it.each(['RESEND_API_KEY', 'LEAD_NOTIFICATION_EMAIL'])('without %s: sends nothing, returns false and logs', async (name) => {
    vi.stubEnv(name, '');
    expect(await sendLeadNotification(input, lead)).toBe(false);
    expect(resend.keys).toHaveLength(0);
    expect(errors.some((line) => line.includes('not sent for lead lead-1'))).toBe(true);
  });

  it('returns false and logs (without addresses) when Resend reports an error', async () => {
    resend.next = { data: null, error: { name: 'validation_error', message: 'Invalid reply_to: fixture@example.com' } };
    expect(await sendLeadNotification(input, lead)).toBe(false);
    expect(errors.join('\n')).toContain('owner email failed for lead lead-1: validation_error');
    expect(errors.join('\n')).not.toContain('fixture@example.com');
  });

  it('gives up waiting after the send timeout, returns false and logs', async () => {
    vi.useFakeTimers();
    try {
      resend.next = 'hang';
      const result = sendLeadNotification(input, lead);
      await vi.advanceTimersByTimeAsync(SEND_TIMEOUT_MS);
      expect(await result).toBe(false);
      expect(errors.join('\n')).toContain('owner email timed out for lead lead-1');
    } finally {
      vi.useRealTimers();
    }
  });

  it('returns false and logs when Resend throws', async () => {
    resend.next = new TypeError('fetch failed');
    expect(await sendLeadNotification(input, lead)).toBe(false);
    expect(errors.join('\n')).toContain('owner email failed for lead lead-1: TypeError');
  });
});
