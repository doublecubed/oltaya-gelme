import { defineConfig } from 'vitest/config';

// Security-rule tests need the Database emulator: run with `npm run test:rules`.
export default defineConfig({
  test: { include: ['test/**/*.test.ts'], environment: 'node', testTimeout: 20_000, fileParallelism: false },
});
