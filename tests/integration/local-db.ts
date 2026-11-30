// Integration tests that WRITE rows may only touch a local database: they run
// when DATABASE_URL points at a local host, or when ALLOW_DB_WRITE_TESTS=true
// is set explicitly. Shared by every write test so the rule lives in one place.
export function canWriteToDatabase(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  if (process.env.ALLOW_DB_WRITE_TESTS === 'true') return true;
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}
