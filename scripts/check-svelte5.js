/**
 * Compiles every component with Svelte 5, so the kit stays usable from a
 * Svelte 5 app (where its components run in legacy mode). Svelte 5 is not a
 * dependency: CI installs it beside the project and passes its folder.
 *
 *   npm install --no-save --prefix .svelte5 svelte@5
 *   node scripts/check-svelte5.js .svelte5
 *
 * An error fails the check, and so does any warning that is not an
 * accessibility hint, because Svelte 5 warnings are the next version's errors.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = path.resolve(process.argv[2] || '.svelte5');
const require = createRequire(path.join(prefix, 'package.json'));
const svelteDir = path.dirname(require.resolve('svelte/package.json'));
const { version } = JSON.parse(fs.readFileSync(path.join(svelteDir, 'package.json'), 'utf-8'));
if (!version.startsWith('5.')) {
  console.error(`Expected Svelte 5 in ${prefix}, found ${version}.`);
  process.exit(1);
}
const { compile } = await import(pathToFileURL(path.join(svelteDir, 'src', 'compiler', 'index.js')).href);

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.svelte')) files.push(file);
  }
};
walk(path.join(root, 'src', 'components'));

const problems = [];
for (const file of files) {
  const name = path.relative(root, file);
  try {
    const { warnings } = compile(fs.readFileSync(file, 'utf-8'), { filename: file, generate: 'client' });
    for (const warning of warnings) {
      if (!warning.code.startsWith('a11y'))
        problems.push(`${name}: ${warning.code}: ${warning.message.split('\n')[0]}`);
    }
  } catch (error) {
    problems.push(`${name}: ${error.code || 'error'}: ${String(error.message).split('\n')[0]}`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`svelte ${version}: ${files.length} components compile`);
