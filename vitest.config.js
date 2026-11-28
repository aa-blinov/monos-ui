import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  // Without the browser condition Svelte resolves to its server build, where
  // onMount never runs, and every component that measures or observes on mount
  // would be tested half-alive.
  resolve: { conditions: ['browser'] },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    globals: false,
    setupFiles: ['tests/setup.js'],
  },
});
