// Target check for `npm run content:apply`: which database it may write to.
// Local hosts are always allowed; any other host needs --confirm-host to equal
// the host parsed from the connection string. The URL rules are the seed
// guard's (parseConnectionUrl), and the URL is never printed.
import { LOCAL_SEED_HOSTS, parseConnectionUrl, type SeedConnection } from './seed-guard';

export type ContentTarget = {
  host: string;
  local: boolean;
  connection: SeedConnection;
  /** TLS for remote hosts (Neon requires it) unless the URL says sslmode=disable. */
  ssl: boolean;
};

export type ContentGuardResult = { ok: true; target: ContentTarget } | { ok: false; reason: string };

function isSet(value: string | undefined): boolean {
  return value !== undefined && value !== '' && value !== '0' && value.toLowerCase() !== 'false';
}

export function checkContentTarget(input: {
  databaseUrl: string | undefined;
  confirmHost: string | undefined;
  env: Partial<Record<'CI' | 'VERCEL', string>>;
}): ContentGuardResult {
  if (isSet(input.env.CI) || isSet(input.env.VERCEL)) {
    return { ok: false, reason: 'running in CI or a Vercel build. Content is loaded by hand, from your own machine.' };
  }
  if (!input.databaseUrl) return { ok: false, reason: 'DATABASE_URL is not set (in the --env-file, or in .env).' };

  const parsed = parseConnectionUrl(input.databaseUrl);
  if (!parsed.ok) return parsed;
  const local = (LOCAL_SEED_HOSTS as readonly string[]).includes(parsed.host);

  const confirm = input.confirmHost?.trim().toLowerCase();
  if (!local && confirm !== parsed.host) {
    return {
      ok: false,
      reason: confirm
        ? `--confirm-host "${input.confirmHost}" does not match the database host in the connection string. Nothing was done.`
        : `the database host is "${parsed.host}", not local. Pass --confirm-host ${parsed.host} to confirm you mean this database.`,
    };
  }
  if (local && confirm && confirm !== parsed.host) {
    return { ok: false, reason: `--confirm-host "${input.confirmHost}" does not match the database host in the connection string. Nothing was done.` };
  }

  // sslmode comes from the already validated URL; remote defaults to TLS on.
  const sslmode = new URL(input.databaseUrl).searchParams.get('sslmode');
  const ssl = sslmode ? sslmode !== 'disable' : !local;
  return { ok: true, target: { host: parsed.host, local, connection: parsed.connection, ssl } };
}
