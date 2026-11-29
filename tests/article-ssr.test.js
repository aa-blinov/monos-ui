// @vitest-environment node
// The node environment compiles components for the server, as SvelteKit does.
import { expect, test } from 'vitest';
import { JSDOM } from 'jsdom';
import { VERSION } from 'svelte/compiler';
import FootnotesHarness from './fixtures/FootnotesHarness.svelte';

async function renderHtml(Component, props) {
  if (VERSION.startsWith('4.')) return Component.render(props).html;
  // Named through a variable: Svelte 4 has no `svelte/server`, and a literal
  // would be resolved when this file is transformed, before the branch runs.
  const server = 'svelte/server';
  const { render } = await import(/* @vite-ignore */ server);
  return render(Component, { props }).body;
}

// The parser closes a <p> at a block element inside it, so markup that nests
// one comes out split: more paragraphs than were written, and a page that no
// longer matches what hydration expects.
test('server-rendered footnotes with previews keep every paragraph whole', async () => {
  const html = await renderHtml(FootnotesHarness, { preview: true });
  const { document } = new JSDOM(`<body>${html}</body>`).window;
  const paragraphs = [...document.querySelectorAll('p')];
  expect(paragraphs).toHaveLength(4);
  expect(paragraphs[0].textContent.replace(/\s+/g, ' ')).toContain('Most beds were dug by hand');
  // The note shown on hover stays inside the reference's paragraph.
  expect(paragraphs[0].querySelector('sup a[aria-label="Footnote 1"]')).toBeTruthy();
  expect(paragraphs[0].textContent).toContain('The 1970 survey');
  expect(paragraphs.every((p) => p.querySelector('div') === null)).toBe(true);
});

test('server-rendered references are numbered in the order of the text', async () => {
  const html = await renderHtml(FootnotesHarness, {});
  const { document } = new JSDOM(`<body>${html}</body>`).window;
  const labels = [...document.querySelectorAll('sup a')].map((a) => a.getAttribute('aria-label'));
  expect(labels).toEqual(['Footnote 1', 'Footnote 2', 'Footnote 1', 'Footnote 3']);
});
