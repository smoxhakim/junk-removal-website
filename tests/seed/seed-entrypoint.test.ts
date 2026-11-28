import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// Runs the real seed entry point (prisma/seed.ts) through tsx. No database is
// needed: every case must be refused before any connection is attempted.

function runSeed(env: Record<string, string>) {
  return spawnSync(process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 30_000,
    // CI/VERCEL cleared so the host check itself is what refuses; dotenv never
    // overrides variables that are already set.
    env: { ...process.env, CI: '', VERCEL: '', NODE_ENV: 'development', ...env },
  });
}

describe('db:seed entry point', () => {
  it('refuses a non-local host with exit code 1 before connecting', () => {
    const result = runSeed({ DATABASE_URL: 'postgresql://seed@db.invalid:5432/app' });
    expect(result.status).toBe(1);
    // The refusal text (not a DNS/connection error) proves the guard ran first.
    expect(result.stderr).toMatch(/db:seed refused: DATABASE_URL host is "db\.invalid"/);
    expect(result.stdout).not.toMatch(/upserted/);
  }, 30_000);

  it('refuses in production with exit code 1', () => {
    const result = runSeed({ DATABASE_URL: 'postgresql://seed@127.0.0.1:5433/app', NODE_ENV: 'production' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/db:seed refused: NODE_ENV is "production"/);
  }, 30_000);
});
