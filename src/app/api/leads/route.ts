import { createLeadsHandler } from '@/lib/leads/handler';
import { sendLeadNotification } from '@/lib/leads/notify';
import { checkLeadRateLimit, clientIp } from '@/lib/leads/rate-limit';
import { storeLead } from '@/lib/leads/store';
import { prisma } from '@/lib/prisma';

// POST /api/leads: submit a quote request (src/lib/leads/handler.ts).
// Node runtime (Prisma's pg adapter); never cached.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = createLeadsHandler({
  rateLimit: checkLeadRateLimit,
  clientIp,
  store: (input) => storeLead(prisma, input),
  notify: sendLeadNotification,
});
