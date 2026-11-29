import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';
// TypeScript comes with svelte-check, so the check needs no dependency of its own.
import ts from 'typescript';
import { renderTypes } from '../scripts/build-types.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const typesDir = path.join(root, 'types');

test('the committed declarations match the components', () => {
  const files = renderTypes();
  for (const [file, text] of Object.entries(files)) {
    const committed = fs.readFileSync(path.join(typesDir, file), 'utf-8');
    assert.equal(committed, text, `types/${file} is stale: run npm run build:types`);
  }
  const committedComponents = fs.readdirSync(path.join(typesDir, 'components')).sort();
  const expected = Object.keys(files)
    .filter((file) => file.startsWith('components/'))
    .map((file) => file.slice('components/'.length))
    .sort();
  assert.deepEqual(committedComponents, expected, 'types/components has a declaration for a component that is gone');
});

// A consumer's file, compiled in strict mode against the declarations the
// package points at: every runtime export has to be declared, and the
// literal unions have to reject a wrong value.
test('the declarations compile and cover every export', async () => {
  const runtime = Object.keys(await import('../src/index.js')).sort();
  const consumer = path.join(root, '__consumer__.ts');
  const source = `
import * as kit from '@monos/ui';
import type { Config } from 'tailwindcss';
import { Button, Chip, CopyButton, toast, createShortcuts } from '@monos/ui';
import { ChatPanel } from '@monos/ui/chat';
import { pop, EASE_CSS } from '@monos/ui/motion';
import preset from '@monos/ui/tailwind-preset';

export const names: (keyof typeof kit)[] = ${JSON.stringify(runtime)};
const button = new Button({ target: document.body, props: { variant: 'primary', size: 'sm' } });
button.$on('click', (event) => event.clientX);
// @ts-expect-error a variant the kit does not have
new Button({ target: document.body, props: { variant: 'bogus' } });
toast('Saved');
toast({ title: 'Saved', tone: 'success' });
const toastId: string = toast({ id: 'save', title: 'Saved' });
void toastId;
// Events dispatched from the markup, or with a name picked at run time, carry a detail.
new Chip({ target: document.body }).$on('remove', (event) => event.detail);
new CopyButton({ target: document.body }).$on('copy', (event) => event.detail);
export const config = { content: [], presets: [preset] } satisfies Config;
createShortcuts().register({ id: 'save', keys: ['mod+s', 'ctrl+s'], run: () => {} });
void ChatPanel; void pop; void EASE_CSS.out; void preset.theme;
// A form and its summary: the summary takes the form, or errors as a list or a map.
const signup = kit.createForm({ initial: { email: '' }, rules: { email: [kit.required(), kit.email()] } });
const submit: (event?: Event) => Promise<void> = signup.handleSubmit(async (values) => values.email);
void submit;
new kit.ErrorSummary({ target: document.body, props: { form: signup } });
new kit.ErrorSummary({ target: document.body, props: { errors: [{ id: 'email', message: 'Enter your email.' }] } });
new kit.ErrorSummary({ target: document.body, props: { errors: { email: 'Enter your email.' } } });
// @ts-expect-error an error needs a message
new kit.ErrorSummary({ target: document.body, props: { errors: [{ id: 'email' }] } });
// A sparkline takes gaps and a size in pixels or any length; a scatter point needs x and y.
new kit.Sparkline({ target: document.body, props: { label: 'Load', values: [1, null, 3], width: 80, tone: 'danger' } });
// @ts-expect-error a tone the kit does not have
new kit.Sparkline({ target: document.body, props: { tone: 'pink' } });
new kit.ScatterChart({ target: document.body, props: { series: [{ name: 'A', points: [{ x: 1, y: 2, label: 'One' }] }] } });
// @ts-expect-error a point needs a y
new kit.ScatterChart({ target: document.body, props: { series: [{ name: 'A', points: [{ x: 1 }] }] } });
`;
  const options = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    skipLibCheck: false,
    types: [],
    paths: {
      '@monos/ui': [path.join(typesDir, 'index.d.ts')],
      '@monos/ui/chat': [path.join(typesDir, 'chat.d.ts')],
      '@monos/ui/motion': [path.join(typesDir, 'motion.d.ts')],
      '@monos/ui/tailwind-preset': [path.join(typesDir, 'tailwind-preset.d.ts')],
    },
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  host.readFile = (file) => (path.resolve(file) === consumer ? source : readFile(file));
  host.fileExists = (file) => path.resolve(file) === consumer || fileExists(file);
  const program = ts.createProgram([consumer], options, host);
  const diagnostics = ts
    .getPreEmitDiagnostics(program)
    // Svelte's own declarations are not the kit's to fix.
    .filter(
      (item) => !item.file || item.file.fileName.includes('/types/') || path.resolve(item.file.fileName) === consumer,
    );
  const messages = diagnostics.map((item) => {
    const where = item.file
      ? `${path.relative(root, item.file.fileName)}:${item.file.getLineAndCharacterOfPosition(item.start).line + 1}`
      : '';
    return `${where} ${ts.flattenDiagnosticMessageText(item.messageText, '\n')}`;
  });
  assert.deepEqual(messages, []);
  // A full TypeScript program over every declaration takes about three seconds
  // alone, and more beside the other suites on a busy machine; the default five
  // seconds failed there, not the declarations.
}, 60000);
