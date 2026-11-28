/**
 * Opens the built gallery in real browsers and checks what jsdom cannot see:
 * no page error or console error, no sideways scroll from a phone to a desktop
 * in either reading direction, and no axe violation in any theme or mode. It
 * also saves a picture of every section, for a person to look through.
 *
 * Playwright and axe-core are not dependencies of the kit; CI installs them
 * beside the project and passes the folder:
 *
 *   npm run build:gallery
 *   npm install --no-save --prefix .audit playwright@1.49.1 axe-core@4.10.2
 *   .audit/node_modules/.bin/playwright install --with-deps chromium firefox webkit
 *   node scripts/audit-gallery.js --prefix .audit --browsers chromium,firefox,webkit
 *
 * Pictures land in audit/<browser>/. Pixel comparison is left out on purpose:
 * text renders differently on each system, so a baseline made on one machine
 * fails on another; the pictures are evidence, the checks are the gate.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(' ')
    .split('--')
    .filter(Boolean)
    .map((pair) => pair.trim().split(/\s+/)),
);
const prefix = path.resolve(root, args.prefix || '.audit');
const browsers = (args.browsers || 'chromium').split(',');
const out = path.resolve(root, args.out || 'audit');
const port = Number(args.port || 4173);
const require = createRequire(path.join(prefix, 'package.json'));
const playwright = require('playwright');
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf-8');

const THEMES = ['gruvbox', 'github', 'dracula', 'nord', 'solarized', 'catppuccin'];
const WIDTHS = [320, 375, 768, 1024, 1280, 1920];
const failures = [];
const fail = (browser, message) => failures.push(`[${browser}] ${message}`);

function serve() {
  if (!fs.existsSync(path.join(root, 'dist-gallery', 'index.html'))) {
    console.error('dist-gallery is missing: run npm run build:gallery first.');
    process.exit(1);
  }
  const vite = path.join(root, 'node_modules', '.bin', 'vite');
  const child = spawn(vite, ['preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve, reject) => {
    child.stdout.on('data', (chunk) => {
      if (String(chunk).includes(String(port))) resolve(child);
    });
    child.on('exit', (code) => reject(new Error(`vite preview exited with ${code}`)));
  });
}

async function open(page, url, settings) {
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(({ theme, mode, dir }) => {
    const element = document.documentElement;
    element.dataset.theme = theme;
    element.dataset.mode = mode;
    element.dir = dir;
  }, settings);
  await page.waitForSelector('#start');
  // Fonts and lazy pictures change widths; the checks wait for them.
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(300);
}

async function audit(name) {
  const browser = await playwright[name].launch();
  const page = await browser.newPage();
  const url = `http://127.0.0.1:${port}/`;
  page.on('pageerror', (error) => fail(name, `page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') fail(name, `console error: ${message.text()}`);
  });

  for (const dir of ['ltr', 'rtl']) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, url, { theme: 'gruvbox', mode: 'light', dir });
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 0) fail(name, `${dir} at ${width}px scrolls sideways by ${extra}px`);
    }
  }

  // Every theme and mode in the first browser; one pass in the others, since
  // the colours are the same CSS everywhere.
  const runs =
    name === browsers[0]
      ? THEMES.flatMap((theme) => ['light', 'dark'].map((mode) => ({ theme, mode })))
      : [{ theme: 'gruvbox', mode: 'light' }];
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const run of runs) {
    await open(page, url, { ...run, dir: 'ltr' });
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run(document, { resultTypes: ['violations'] });
      return result.violations.map((item) => `${item.id} (${item.nodes.length}): ${item.nodes[0].target.join(' ')}`);
    });
    for (const violation of violations) fail(name, `axe ${run.theme} ${run.mode}: ${violation}`);
  }

  const folder = path.join(out, name);
  fs.mkdirSync(folder, { recursive: true });
  const shots = name === browsers[0] ? [1280, 375] : [1280];
  for (const width of shots) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, url, { theme: 'gruvbox', mode: 'light', dir: 'ltr' });
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll('main section[id], section[id]')].map((s) => s.id),
    );
    for (const id of [...new Set(ids)]) {
      const section = page.locator(`[id="${id}"]`).first();
      await section.scrollIntoViewIfNeeded();
      await section.screenshot({ path: path.join(folder, `${width}-${id}.png`), animations: 'disabled' });
    }
  }

  await browser.close();
  console.log(`${name}: done`);
}

const server = await serve();
try {
  for (const name of browsers) await audit(name);
} finally {
  server.kill();
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`gallery audit passed in ${browsers.join(', ')}; pictures in ${path.relative(root, out)}/`);
