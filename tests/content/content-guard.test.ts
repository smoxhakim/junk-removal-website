import { describe, expect, it } from 'vitest';
import { formatReport, parseArgs } from '../../prisma/content-cli';
import { checkContentTarget } from '../../prisma/content-guard';

const LOCAL = 'postgresql://junk:pw@127.0.0.1:5433/junk_removal';
const REMOTE = 'postgresql://owner:s3cretPW@ep-cool-1234.us-east-2.aws.neon.tech/neondb?sslmode=require';
const check = (databaseUrl: string | undefined, confirmHost?: string, env = {}) => checkContentTarget({ databaseUrl, confirmHost, env });

describe('content target guard', () => {
  it('allows a local database without --confirm-host, with no TLS by default', () => {
    expect(check(LOCAL)).toMatchObject({ ok: true, target: { host: '127.0.0.1', local: true, ssl: false } });
  });

  it('refuses a remote host without --confirm-host and names the host to confirm', () => {
    const result = check(REMOTE);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.reason).toContain('--confirm-host ep-cool-1234.us-east-2.aws.neon.tech');
  });

  it('refuses a remote host when --confirm-host differs, and accepts it when equal (case-insensitive)', () => {
    expect(check(REMOTE, 'other.example.net')).toMatchObject({ ok: false });
    expect(check(REMOTE, 'EP-cool-1234.us-east-2.aws.neon.tech')).toMatchObject({ ok: true, target: { local: false, ssl: true } });
  });

  it('refuses a --confirm-host that does not match even for a local database', () => {
    expect(check(LOCAL, 'elsewhere')).toMatchObject({ ok: false });
  });

  it('never puts the connection string, password or user in a reason', () => {
    const reasons = [
      check(REMOTE),
      check(REMOTE, 'wrong.host'),
      check('postgresql://owner:s3cretPW@host/db with space'),
      check('mysql://owner:s3cretPW@host/db'),
      check('postgresql://owner:s3cretPW@host/db?host=evil.test', 'host'),
      check('postgresql://owner:s3cretPW@host/db%ZZ', 'host'),
    ].map((r) => (r.ok ? '' : r.reason));
    for (const reason of reasons) {
      expect(reason).not.toContain('s3cretPW');
      expect(reason).not.toContain('owner');
      expect(reason).not.toContain('@');
    }
  });

  it('applies the seed guard URL rules (whitespace, scheme, host in the query string)', () => {
    expect(check('postgresql://u:p@127.0.0.1/db x')).toMatchObject({ ok: false });
    expect(check('http://127.0.0.1/db')).toMatchObject({ ok: false });
    expect(check('postgresql://u:p@127.0.0.1/db?host=evil.test')).toMatchObject({ ok: false });
  });

  it('refuses without a URL and in CI or Vercel', () => {
    expect(check(undefined)).toMatchObject({ ok: false });
    expect(check(LOCAL, undefined, { CI: 'true' })).toMatchObject({ ok: false });
    expect(check(LOCAL, undefined, { VERCEL: '1' })).toMatchObject({ ok: false });
  });

  it('honours sslmode=disable on a remote host', () => {
    expect(check('postgresql://u:p@db.test/x?sslmode=disable', 'db.test')).toMatchObject({ ok: true, target: { ssl: false } });
  });
});

describe('content:apply options', () => {
  it('defaults to a dry run on content/site.json and .env', () => {
    expect(parseArgs([])).toEqual({ ok: true, args: { file: 'content/site.json', envFile: '.env', apply: false } });
  });
  it('reads every option', () => {
    expect(parseArgs(['--file', 'a.json', '--env-file', 'e', '--confirm-host', 'h', '--apply'])).toEqual({
      ok: true,
      args: { file: 'a.json', envFile: 'e', confirmHost: 'h', apply: true },
    });
  });
  it('rejects unknown options and missing values', () => {
    expect(parseArgs(['--force'])).toMatchObject({ ok: false });
    expect(parseArgs(['--file'])).toMatchObject({ ok: false });
    expect(parseArgs(['--file', '--apply'])).toMatchObject({ ok: false });
  });
  it('says "No changes." when nothing differs', () => {
    const report = formatReport({ ok: true, tables: [{ table: 'Service', created: [], updated: [], unchanged: ['a'] }] }, true);
    expect(report).toContain('Service: 0 created, 0 updated, 1 unchanged');
    expect(report).toContain('No changes.');
  });
});
