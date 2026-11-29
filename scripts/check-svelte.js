/**
 * Compiles every component with the Svelte found under a folder, so the kit
 * stays usable from both majors it supports. The repository develops on
 * Svelte 5 (where the components run in legacy mode); CI also installs
 * Svelte 4 over it with `--no-save` and runs this again.
 *
 *   node scripts/check-svelte.js            # the project's own Svelte
 *   node scripts/check-svelte.js <prefix>   # the Svelte under <prefix>
 *
 * An error fails the check, and so does any warning that is not an
 * accessibility hint: a Svelte 5 warning is the next version's error, and a
 * Svelte 4 one marks markup the older compiler reads differently.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = path.resolve(process.argv[2] || root);
const require = createRequire(path.join(prefix, 'package.json'));
const svelteDir = path.dirname(require.resolve('svelte/package.json'));
const { version } = JSON.parse(fs.readFileSync(path.join(svelteDir, 'package.json'), 'utf-8'));
const major = Number(version.split('.')[0]);
if (major !== 4 && major !== 5) {
  console.error(`Expected Svelte 4 or 5 in ${prefix}, found ${version}.`);
  process.exit(1);
}
// `require` resolves the CommonJS build, whose exports arrive as `default`.
const compiler = await import(pathToFileURL(require.resolve('svelte/compiler')).href);
const compile = compiler.compile ?? compiler.default.compile;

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
    const { warnings } = compile(fs.readFileSync(file, 'utf-8'), {
      filename: file,
      generate: major === 4 ? 'dom' : 'client',
    });
    for (const warning of warnings) {
      if (!warning.code?.startsWith('a11y'))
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
