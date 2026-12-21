import { defineConfig } from 'vitest/config';

// Needs the Firestore and Auth emulators: `pnpm test:emulator` at the repo root starts them.
export default defineConfig({
  test: { include: ['test/**/*.test.ts'], fileParallelism: false, testTimeout: 15_000 },
});
