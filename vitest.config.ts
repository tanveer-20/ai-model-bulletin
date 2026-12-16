import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Domain/logic tests are environment-agnostic; files that need a DOM
    // (localStorage, fetch) opt in with a `@vitest-environment jsdom` docblock.
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'scripts/**/*.{test,spec}.ts'],
    exclude: ['node_modules/**', 'dist/**', 'tests/e2e/**'],
    passWithNoTests: false,
    reporters: process.env.CI ? ['default', 'github-actions'] : ['default'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**', 'src/services/**', 'src/utils/**'],
      reporter: ['text', 'html'],
    },
  },
});
