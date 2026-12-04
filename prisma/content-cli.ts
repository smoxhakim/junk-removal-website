// `npm run content:apply -- --file content/demo.json [--env-file .env.production.local]
//   [--confirm-host <host>] [--apply]`
//
// Loads the content file into the database. Without --apply it is a dry run:
// it reads, prints what would be created, updated or unchanged per table, and
// writes nothing. With --apply it writes in one transaction. Never deletes rows,
// never touches QuoteRequest or LeadPhoto (prisma/content-apply.ts). Non-local
// hosts need --confirm-host (prisma/content-guard.ts). The connection string is
// read from the --env-file (or .env) and never printed.
import { readFileSync } from 'node:fs';
import { parse as parseEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { syncContent, type ContentResult } from './content-apply';
import { checkContentTarget } from './content-guard';
import { parseContent } from './content-schema';

export type CliArgs = { file: string; envFile: string; confirmHost?: string; apply: boolean };

export function parseArgs(argv: string[]): { ok: true; args: CliArgs } | { ok: false; reason: string } {
  const args: CliArgs = { file: 'content/site.json', envFile: '.env', apply: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--apply') args.apply = true;
    else if (flag === '--file' || flag === '--env-file' || flag === '--confirm-host') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) return { ok: false, reason: `${flag} needs a value.` };
      if (flag === '--file') args.file = value;
      else if (flag === '--env-file') args.envFile = value;
      else args.confirmHost = value;
    } else return { ok: false, reason: `unknown option "${flag}". Options: --file, --env-file, --confirm-host, --apply.` };
  }
  return { ok: true, args };
}

export function formatReport(result: Extract<ContentResult, { ok: true }>, applied: boolean): string {
  const lines: string[] = [];
  let changes = 0;
  for (const t of result.tables) {
    changes += t.created.length + t.updated.length;
    lines.push(`${t.table}: ${t.created.length} ${applied ? 'created' : 'to create'}, ${t.updated.length} ${applied ? 'updated' : 'to update'}, ${t.unchanged.length} unchanged`);
    for (const name of t.created) lines.push(`  + ${name}`);
    for (const name of t.updated) lines.push(`  ~ ${name}`);
  }
  lines.push(
    changes === 0
      ? 'No changes.'
      : applied
        ? 'Applied. Redeploy the site so it reads the new content (pages refresh hourly otherwise).'
        : 'Dry run: nothing was written. Run again with --apply to write these changes.',
  );
  return lines.join('\n');
}

async function main(): Promise<number> {
  const parsedArgs = parseArgs(process.argv.slice(2));
  if (!parsedArgs.ok) {
    console.error(`content:apply refused: ${parsedArgs.reason}`);
    return 1;
  }
  const { args } = parsedArgs;

  let json: unknown;
  try {
    json = JSON.parse(readFileSync(args.file, 'utf8'));
  } catch (error) {
    console.error(`content:apply refused: cannot read ${args.file} as JSON (${error instanceof Error ? error.message : 'unknown error'}).`);
    return 1;
  }
  const content = parseContent(json);
  if (!content.ok) {
    console.error(`content:apply refused: ${args.file} is not valid:`);
    for (const problem of content.problems) console.error(`  - ${problem}`);
    return 1;
  }

  let envText: string;
  try {
    envText = readFileSync(args.envFile, 'utf8');
  } catch {
    console.error(`content:apply refused: cannot read the env file ${args.envFile}.`);
    return 1;
  }
  // Only DATABASE_URL is taken, from the named file alone: an exported shell variable never overrides it.
  const check = checkContentTarget({
    databaseUrl: parseEnv(envText).DATABASE_URL,
    confirmHost: args.confirmHost,
    env: { CI: process.env.CI, VERCEL: process.env.VERCEL },
  });
  if (!check.ok) {
    console.error(`content:apply refused: ${check.reason}`);
    return 1;
  }
  const { target } = check;

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ ...target.connection, ...(target.ssl ? { ssl: true } : {}), connectionTimeoutMillis: 8000 }),
  });
  try {
    const result = await prisma.$transaction((tx) => syncContent(tx, content.content, { write: args.apply }), {
      isolationLevel: 'Serializable',
      timeout: 30_000,
    });
    if (!result.ok) {
      console.error(`content:apply refused: ${result.reason}`);
      return 1;
    }
    console.log(`${args.apply ? 'APPLY' : 'DRY RUN'} on ${target.host}${content.content.demo ? ' (demo content)' : ''}, file ${args.file}`);
    console.log(formatReport(result, args.apply));
    return 0;
  } finally {
    await prisma.$disconnect().catch(() => undefined);
  }
}

// Run only as the entry point, so tests can import parseArgs and formatReport.
if (process.argv[1] && /content-cli\.[cm]?[jt]s$/.test(process.argv[1])) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      // The message of a driver error can name the host; it never holds the password.
      console.error(`content:apply failed: ${error instanceof Error ? error.name : 'unknown error'}${(error as { code?: string })?.code ? ` (${(error as { code?: string }).code})` : ''}`);
      process.exitCode = 1;
    },
  );
}
