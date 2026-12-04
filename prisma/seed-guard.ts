// Safety guard for the development seed (prisma/seed.ts).
//
// The seed writes fictional business data, so it may only ever touch a local
// database. It refuses unless DATABASE_URL points at localhost or 127.0.0.1,
// and refuses outright in production, CI and Vercel builds. Kept free of
// database code so it can be unit-tested (tests/seed/seed-guard.test.ts).
//
// The guard returns the connection fields it validated, and the seed connects
// with exactly those. The raw URL is never handed to the driver, because
// node-postgres parses connection strings differently from `new URL()`
// (whitespace, query-string hosts, other schemes), which could otherwise let a
// URL that looks local connect somewhere else.

export const LOCAL_SEED_HOSTS = ['localhost', '127.0.0.1'] as const;

const POSTGRES_SCHEMES = ['postgres:', 'postgresql:'];

export type SeedEnv = Partial<Record<'DATABASE_URL' | 'NODE_ENV' | 'CI' | 'VERCEL', string>>;

export type SeedConnection = {
  host: string;
  port: number;
  user?: string;
  password?: string;
  database: string;
};

export type SeedGuardResult =
  | { ok: true; host: string; connection: SeedConnection }
  | { ok: false; reason: string };

function isSet(value: string | undefined): boolean {
  return value !== undefined && value !== '' && value !== '0' && value.toLowerCase() !== 'false';
}

export function checkSeedEnvironment(env: SeedEnv): SeedGuardResult {
  if (env.NODE_ENV?.trim().toLowerCase() === 'production') {
    return { ok: false, reason: 'NODE_ENV is "production". The development seed never runs in production.' };
  }
  if (isSet(env.CI) || isSet(env.VERCEL)) {
    return { ok: false, reason: 'running in CI or a Vercel build. The development seed is local-only.' };
  }

  const url = env.DATABASE_URL;
  if (!url) {
    return { ok: false, reason: 'DATABASE_URL is not set. Point it at the local database (see README "Local Postgres").' };
  }
  return parseConnectionUrl(url, (host) =>
    (LOCAL_SEED_HOSTS as readonly string[]).includes(host)
      ? undefined
      : `DATABASE_URL host is "${host || '(empty)'}". The development seed only runs against ${LOCAL_SEED_HOSTS.join(' or ')}.`,
  );
}

/**
 * The hardened connection-URL rules, shared by the seed guard and the content
 * loader (prisma/content-cli.ts): no whitespace, control characters or
 * backslashes, only postgres schemes, no host in the query string, a valid
 * database name. `checkHost` may reject the host (the seed accepts only local
 * ones). Returns the validated fields; callers connect with these, never with
 * the raw URL, and never print the URL.
 */
export function parseConnectionUrl(url: string, checkHost?: (host: string) => string | undefined): SeedGuardResult {
  // Whitespace, control characters and backslashes are where the two parsers disagree.
  if (/[\u0000- \u007f\\]/.test(url)) {
    return { ok: false, reason: 'DATABASE_URL contains whitespace, control characters or a backslash.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: 'DATABASE_URL is not a valid connection URL.' };
  }
  if (!POSTGRES_SCHEMES.includes(parsed.protocol)) {
    return { ok: false, reason: `DATABASE_URL must start with postgres:// or postgresql:// (got "${parsed.protocol}").` };
  }
  // node-postgres lets `?host=` / `?hostaddr=` override the URL's host.
  if (parsed.searchParams.has('host') || parsed.searchParams.has('hostaddr')) {
    return { ok: false, reason: 'DATABASE_URL sets a host in its query string. Put the host in the URL itself.' };
  }

  const host = parsed.hostname.toLowerCase();
  const hostProblem = checkHost?.(host);
  if (hostProblem) return { ok: false, reason: hostProblem };

  let database: string;
  let user: string;
  let password: string;
  try {
    database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    user = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
  } catch {
    return { ok: false, reason: 'DATABASE_URL contains an invalid %-escape.' };
  }
  if (!database) {
    return { ok: false, reason: 'DATABASE_URL has no database name.' };
  }

  return {
    ok: true,
    host,
    connection: {
      host,
      port: parsed.port ? Number(parsed.port) : 5432,
      ...(user ? { user } : {}),
      ...(password ? { password } : {}),
      database,
    },
  };
}
