import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seedBusinessProfile } from '../../prisma/seed-data';
import { checkSeedEnvironment } from '../../prisma/seed-guard';

// No database needed: the guard is pure, and the wiring checks read files.

const LOCAL_URL = 'postgresql://junk:pw@127.0.0.1:5433/junk_removal';

describe('development seed guard', () => {
  it.each([
    ['127.0.0.1', LOCAL_URL],
    ['localhost', 'postgresql://junk:pw@localhost:5433/junk_removal'],
    ['localhost', 'postgres://junk:pw@LOCALHOST:5433/junk_removal'],
  ])('allows a %s database', (host, url) => {
    expect(checkSeedEnvironment({ DATABASE_URL: url })).toMatchObject({ ok: true, host });
  });

  it('returns the validated connection fields, so the driver never re-parses the URL', () => {
    expect(
      checkSeedEnvironment({ DATABASE_URL: 'postgresql://junk:p%40ss@127.0.0.1:5433/junk_removal?sslmode=disable' }),
    ).toEqual({
      ok: true,
      host: '127.0.0.1',
      connection: { host: '127.0.0.1', port: 5433, user: 'junk', password: 'p@ss', database: 'junk_removal' },
    });
    expect(checkSeedEnvironment({ DATABASE_URL: 'postgresql://localhost/junk_removal' })).toMatchObject({
      ok: true,
      connection: { host: 'localhost', port: 5432, database: 'junk_removal' },
    });
  });

  it.each([
    ['a Neon host', 'postgresql://u:p@ep-cool-name-pooler.us-east-2.aws.neon.tech/db?sslmode=require', 'ep-cool-name-pooler.us-east-2.aws.neon.tech'],
    ['a lookalike host', 'postgresql://u:p@localhost.example.com:5432/db', 'localhost.example.com'],
    ['a LAN address', 'postgresql://u:p@192.168.1.20:5432/db', '192.168.1.20'],
    ['an IPv6 loopback (not on the allow-list)', 'postgresql://u:p@[::1]:5432/db', '[::1]'],
    ['an empty host (driver would fall back to PGHOST)', 'postgresql:///db', '(empty)'],
  ])('refuses %s', (_label, url, host) => {
    const result = checkSeedEnvironment({ DATABASE_URL: url });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain(`"${host}"`);
      expect(result.reason).toContain('localhost or 127.0.0.1');
    }
  });

  it('refuses schemes other than postgres: and postgresql:', () => {
    for (const url of ['http://localhost/db', 'https://127.0.0.1/db', 'socket://localhost/var/run/postgresql?db=x']) {
      expect(checkSeedEnvironment({ DATABASE_URL: url })).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/postgres/),
      });
    }
  });

  it('refuses whitespace, control characters and backslashes the driver would parse differently', () => {
    for (const url of [
      ` ${LOCAL_URL}`,
      `${LOCAL_URL} `,
      'postgresql:/\t/junk@localhost/junk_removal',
      'postgresql://junk@localhost\\x@db.example.com/junk_removal',
    ]) {
      expect(checkSeedEnvironment({ DATABASE_URL: url })).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/whitespace/),
      });
    }
  });

  it('refuses a URL without a database name', () => {
    expect(checkSeedEnvironment({ DATABASE_URL: 'postgresql://junk@127.0.0.1:5433' })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/database name/),
    });
  });

  it('refuses a local-looking URL whose query string overrides the host', () => {
    for (const param of ['host', 'hostaddr']) {
      const result = checkSeedEnvironment({ DATABASE_URL: `${LOCAL_URL}?${param}=db.example.com` });
      expect(result).toMatchObject({ ok: false, reason: expect.stringMatching(/query string/) });
    }
  });

  it('refuses when DATABASE_URL is missing, empty or not a URL', () => {
    expect(checkSeedEnvironment({})).toMatchObject({ ok: false, reason: expect.stringMatching(/not set/) });
    expect(checkSeedEnvironment({ DATABASE_URL: '' })).toMatchObject({ ok: false });
    expect(checkSeedEnvironment({ DATABASE_URL: 'not-a-url' })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/not a valid/),
    });
  });

  it('refuses in production, in any letter case, even against a local database', () => {
    for (const NODE_ENV of ['production', 'Production', ' production ']) {
      expect(checkSeedEnvironment({ DATABASE_URL: LOCAL_URL, NODE_ENV })).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/production/),
      });
    }
  });

  it('refuses in CI and Vercel builds even against a local database', () => {
    for (const env of [{ CI: 'true' }, { CI: '1' }, { VERCEL: '1' }]) {
      expect(checkSeedEnvironment({ DATABASE_URL: LOCAL_URL, ...env })).toMatchObject({ ok: false });
    }
    expect(checkSeedEnvironment({ DATABASE_URL: LOCAL_URL, CI: 'false' })).toMatchObject({ ok: true });
  });
});

describe('development seed wiring', () => {
  const root = process.cwd();
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };

  it('is only reachable through `npm run db:seed`', () => {
    expect(pkg.scripts['db:seed']).toBe('prisma db seed');
    // Covers lifecycle hooks too (prebuild, pretest, prepare, ...).
    for (const [name, command] of Object.entries(pkg.scripts)) {
      if (name !== 'db:seed') expect(command, `script "${name}"`).not.toMatch(/seed/i);
    }
  });

  it('is never run by any CI workflow', () => {
    const dir = join(root, '.github', 'workflows');
    const workflows = readdirSync(dir).filter((file) => /\.ya?ml$/.test(file));
    expect(workflows.length).toBeGreaterThan(0);
    for (const file of workflows) {
      expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(/seed/i);
    }
  });
});

describe('development seed data', () => {
  it('is recognisably fictional and invents no credentials', () => {
    expect(seedBusinessProfile.name).toBe('Example Junk Removal');
    expect(seedBusinessProfile.phone).toMatch(/^617-555-01\d\d$/);
    expect(seedBusinessProfile.email).toMatch(/@example\.com$/);
    expect(seedBusinessProfile.licenseNumber).toBeNull();
    expect(seedBusinessProfile.insuranceInfo).toBeNull();
    expect(seedBusinessProfile.yearsInBusiness).toBeNull();
    expect(seedBusinessProfile.guarantees).toEqual([]);
    expect(seedBusinessProfile.paymentMethodsAccepted).toEqual([]);
  });
});
