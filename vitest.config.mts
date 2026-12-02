import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

// Two projects. The database integration tests (tests/) take table-level locks
// and write the same tables; run in parallel, files lock them in different
// orders and Postgres aborts one with "deadlock detected" (40P01), failing a
// random test per run. So the files in tests/ run one after another. The unit
// tests in src/ never touch the database and stay parallel.
export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: 'unit', environment: 'node', include: ['src/**/*.test.{ts,tsx}'] } },
      {
        resolve: { alias },
        test: { name: 'integration', environment: 'node', include: ['tests/**/*.test.{ts,tsx}'], fileParallelism: false },
      },
    ],
  },
});
