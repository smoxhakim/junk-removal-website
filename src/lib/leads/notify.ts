import { Resend } from 'resend';
import { EMAIL_PATTERN, UTM_KEYS, type LeadInput } from '@/lib/validations/lead';
import type { StoredLead } from './store';

// The owner's "new quote request" email, sent through Resend after the lead is
// stored. Plain text plus simple HTML; every visitor value is escaped in the
// HTML and kept off header lines it could break (subject, reply-to).
//
// Env: RESEND_API_KEY, LEAD_NOTIFICATION_EMAIL (the owner's inbox) and
// LEAD_FROM_EMAIL (sender; Resend's onboarding@resend.dev until the owner's
// domain is verified in Resend, which only delivers to the Resend account's
// own address).

export const DEFAULT_LEAD_FROM_EMAIL = 'onboarding@resend.dev';

export type LeadEmail = {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
};

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

// Control characters (CR/LF included), the Unicode line/paragraph separators and
// the bidi overrides/isolates (which could reorder the subject in the inbox).
const HEADER_UNSAFE = new RegExp('[\\u0000-\\u001f\\u007f\\u2028\\u2029\\u202a-\\u202e\\u2066-\\u2069]+', 'g');

/** How long the owner email may take before the visitor gets their answer anyway. */
export const SEND_TIMEOUT_MS = 8000;

/** One line for an email header: control characters (CR/LF included) become spaces. */
export function headerSafe(value: string, max = 150): string {
  return value.replace(HEADER_UNSAFE, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** A single plain address usable as Reply-To, or undefined. */
export function replyToAddress(email: string | undefined): string | undefined {
  if (!email) return undefined;
  return EMAIL_PATTERN.test(email) ? email : undefined;
}

const formatTime = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }).format(date);

export function buildLeadEmail(input: LeadInput, lead: StoredLead): LeadEmail {
  const rows: [string, string][] = [
    ['Name', input.name],
    ['Phone', input.phone],
    ['Email', input.email ?? '—'],
    ['Address', input.address ?? '—'],
    ['ZIP', input.zip],
    ['Town (from ZIP)', lead.townName ?? 'Not in the service-area list'],
    ['Service', lead.serviceName ?? (input.service ? `${input.service} (not an active service)` : 'Not chosen')],
    ['Received', `${formatTime(lead.createdAt)} (Boston time)`],
    ['Lead ID', lead.id],
  ];
  const utm: [string, string][] = UTM_KEYS.flatMap((key) => {
    const value = input[key];
    return value ? [[key, value] as [string, string]] : [];
  });
  const description = input.description ?? '';

  const text = [
    'New quote request from the website.',
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    'What needs to go:',
    description || '—',
    ...(utm.length ? ['', 'Campaign:', ...utm.map(([key, value]) => `${key}: ${value}`)] : []),
    '',
    input.email ? 'Reply to this email to answer the customer.' : 'No email given: call or text the customer.',
  ].join('\n');

  const cell = 'padding:4px 12px 4px 0;vertical-align:top;text-align:left';
  const html = [
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1A2029">',
    '<p style="margin:0 0 12px"><strong>New quote request from the website.</strong></p>',
    '<table role="presentation" style="border-collapse:collapse">',
    ...rows.map(([label, value]) => `<tr><th style="${cell}">${escapeHtml(label)}</th><td style="${cell}">${escapeHtml(value)}</td></tr>`),
    '</table>',
    '<p style="margin:16px 0 4px"><strong>What needs to go:</strong></p>',
    `<p style="margin:0;white-space:pre-wrap">${escapeHtml(description || '—')}</p>`,
    ...(utm.length
      ? [
          '<p style="margin:16px 0 4px"><strong>Campaign:</strong></p>',
          `<p style="margin:0">${utm.map(([key, value]) => `${escapeHtml(key)}: ${escapeHtml(value)}`).join('<br>')}</p>`,
        ]
      : []),
    '</div>',
  ].join('\n');

  return {
    subject: headerSafe(`New quote request: ${input.name}, ${input.zip}`),
    text,
    html,
    replyTo: replyToAddress(input.email),
  };
}

/** Email addresses in a provider's error text are replaced, so a log line never holds one. */
function redact(message: string) {
  return message.replace(/[^\s@<>"']+@[^\s@<>"']+/g, '[email]').slice(0, 200);
}

/**
 * Sends the owner email. Never throws: returns false (and logs, without any
 * customer data) when Resend is not configured or the send fails, because the
 * lead is already stored by then.
 */
export async function sendLeadNotification(input: LeadInput, lead: StoredLead): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFICATION_EMAIL?.trim();
  if (!apiKey || !to) {
    console.error(`[leads] owner email not sent for lead ${lead.id}: RESEND_API_KEY / LEAD_NOTIFICATION_EMAIL not set`);
    return false;
  }
  const from = process.env.LEAD_FROM_EMAIL?.trim() || DEFAULT_LEAD_FROM_EMAIL;
  const email = buildLeadEmail(input, lead);
  try {
    // A stalled send must not hold the visitor's request until the platform
    // timeout (they would see an error and resubmit a lead that is stored).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), SEND_TIMEOUT_MS);
    });
    const send = new Resend(apiKey).emails.send({
      from,
      to: [to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      ...(email.replyTo ? { replyTo: email.replyTo } : {}),
    });
    const outcome = await Promise.race([send, timeout]).finally(() => clearTimeout(timer));
    if (outcome === 'timeout') {
      console.error(`[leads] owner email timed out for lead ${lead.id} (may still arrive)`);
      return false;
    }
    const { error } = outcome;
    if (error) {
      console.error(`[leads] owner email failed for lead ${lead.id}: ${error.name}: ${redact(error.message ?? '')}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[leads] owner email failed for lead ${lead.id}: ${error instanceof Error ? error.name : 'unknown error'}`);
    return false;
  }
}
