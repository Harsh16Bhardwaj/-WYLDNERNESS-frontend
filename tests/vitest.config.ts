import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    // Full purchase and packing journeys click through many steps; 5s is tight when suites run in parallel.
    testTimeout: 15000,
  },
});
