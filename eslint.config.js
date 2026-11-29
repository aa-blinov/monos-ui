import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
  { ignores: ['dist-gallery/**', 'node_modules/**', '.svelte5/**', '.audit/**', 'audit/**', '.playwright-mcp/**'] },
  js.configs.recommended,
  ...svelte.configs['flat/base'],
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // ESLint 10 added this rule to the recommended set. It reads one script at a
    // time, so it flags a module-script id counter (`++counter` runs again in the
    // next instance) and a `$:` flag that the next reactive pass reads.
    files: ['**/*.svelte'],
    rules: {
      'no-useless-assignment': 'off',
    },
  },
  {
    files: ['scripts/**/*.js'],
    rules: {
      'no-console': 'off',
    },
  },
  prettier,
];
