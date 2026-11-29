import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VERSION } from 'svelte/compiler';

// The suite listens with `component.$on` and updates with `$set`, the API a
// Svelte 4 app uses and a Svelte 5 app keeps under this flag. The same tests
// then run unchanged on both; Svelte 4 does not know the option.
const compilerOptions = VERSION.startsWith('4.') ? {} : { compatibility: { componentApi: 4 } };

export default defineConfig({
  plugins: [svelte({ compilerOptions })],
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
