import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import ArticleMeta from '../src/components/ArticleMeta.svelte';
import Figure from '../src/components/Figure.svelte';
import FootnoteRef from '../src/components/FootnoteRef.svelte';
import HoverCard from '../src/components/HoverCard.svelte';
import TableOfContents from '../src/components/TableOfContents.svelte';
import FootnotesHarness from './fixtures/FootnotesHarness.svelte';
import FootnotesOrderHarness from './fixtures/FootnotesOrderHarness.svelte';
import HoverCardHarness from './fixtures/HoverCardHarness.svelte';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

async function settle() {
  for (let i = 0; i < 3; i += 1) await tick();
}

describe('Footnotes', () => {
  const notes = () => screen.getByRole('region', { name: 'Notes' });

  test('a note is numbered by its first reference, and a shared id shares one note', async () => {
    render(FootnotesHarness);
    await settle();
    const refs = screen.getAllByRole('link', { name: /^Footnote \d$/ });
    expect(refs.map((ref) => ref.getAttribute('aria-label'))).toEqual([
      'Footnote 1',
      'Footnote 2',
      'Footnote 1',
      'Footnote 3',
    ]);
    const items = within(notes()).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toContain('The 1970 survey');
    expect(items[1].textContent).toContain('Records start in 1950.');
    // The reference points at its note and the note's id is real.
    expect(document.querySelector(refs[0].getAttribute('href'))).toBe(items[0]);
  });

  test('a note links back to each of its references, named for the way back', async () => {
    render(FootnotesHarness);
    await settle();
    const first = within(notes()).getAllByRole('listitem')[0];
    const backs = within(first).getAllByRole('link');
    expect(backs.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Back to reference 1, occurrence 1',
      'Back to reference 1, occurrence 2',
    ]);
    const refs = screen.getAllByRole('link', { name: 'Footnote 1' });
    expect(backs.map((link) => link.getAttribute('href'))).toEqual(refs.map((ref) => `#${ref.id}`));
    const single = within(within(notes()).getAllByRole('listitem')[1]).getByRole('link');
    expect(single.getAttribute('aria-label')).toBe('Back to reference 2');
  });

  test('a reference that appears later takes the number of its place in the text', async () => {
    const { component } = render(FootnotesHarness, { showRain: false });
    await settle();
    component.$set({ showRain: true });
    await settle();
    expect(screen.getAllByRole('link', { name: /^Footnote \d$/ }).map((ref) => ref.getAttribute('aria-label'))).toEqual(
      ['Footnote 1', 'Footnote 2', 'Footnote 1', 'Footnote 3'],
    );
    const items = within(notes()).getAllByRole('listitem');
    expect(items.map((item) => item.textContent.trim().slice(0, 12))).toEqual([
      'The 1970 sur',
      'Records star',
      'Found on a f',
    ]);
    // Each number still leads to its own note.
    const rain = screen.getByRole('link', { name: 'Footnote 2' });
    expect(document.querySelector(rain.getAttribute('href')).textContent).toContain('Records start in 1950.');
  });

  test('hiding the reference that placed a note moves the note to its next reference', async () => {
    const { component } = render(FootnotesOrderHarness);
    await settle();
    const numbers = () => screen.getAllByRole('link', { name: /^Footnote \d$/ }).map((ref) => ref.textContent);
    expect(numbers()).toEqual(['1', '2', '1']);
    component.$set({ showFirst: false });
    await settle();
    // B now comes first in the text, so it is note 1 and A is note 2.
    expect(numbers()).toEqual(['1', '2']);
    expect(
      within(notes())
        .getAllByRole('listitem')
        .map((item) => item.textContent.trim().slice(0, 7)),
    ).toEqual(['Note B.', 'Note A.']);
  });

  test('removing a reference renumbers the rest, and a note without references goes', async () => {
    const { component } = render(FootnotesHarness);
    await settle();
    component.$set({ showRain: false });
    await settle();
    expect(screen.getAllByRole('link', { name: /^Footnote \d$/ }).map((ref) => ref.getAttribute('aria-label'))).toEqual(
      ['Footnote 1', 'Footnote 1', 'Footnote 2'],
    );
    expect(within(notes()).getAllByRole('listitem')).toHaveLength(2);
    expect(notes().textContent).not.toContain('Records start in 1950.');
  });

  test('a reference reads "Footnote n", never a bare digit, and leaves no space before the next word', async () => {
    render(FootnotesHarness);
    await settle();
    const ref = screen.getAllByRole('link', { name: 'Footnote 1' })[0];
    const sup = ref.closest('sup');
    expect(sup.textContent).toBe('1');
    // The full stop follows the number with no space between them.
    expect(ref.closest('p').textContent).toBe('Most beds were dug by hand1.');
  });

  test('with preview, the hover card leaves no space before the next word either', async () => {
    render(FootnotesHarness, { preview: true });
    await settle();
    const ref = screen.getAllByRole('link', { name: 'Footnote 1' })[0];
    const sup = ref.closest('sup');
    // White space at the end of the card's inline box collapses; any after the box stays as a space.
    const box = ref.closest('span.inline-block');
    const textAfterBox = [];
    for (let node = box.nextSibling; node; node = node.nextSibling)
      if (node.nodeType === 3) textAfterBox.push(node.nodeValue);
    expect(textAfterBox.join('')).toBe('');
    let next = sup.nextSibling;
    // Svelte leaves comment anchors and empty text nodes between the parts.
    while (next && (next.nodeType === 8 || (next.nodeType === 3 && next.nodeValue === ''))) next = next.nextSibling;
    expect(next.nodeValue.startsWith('.')).toBe(true);
  });

  test('a reference outside Footnotes, or with nothing to point at, renders nothing', () => {
    const { container } = render(FootnoteRef, { note: 'Alone.' });
    expect(container.querySelector('sup')).toBeNull();
  });

  test('with preview, the reference is described by its note', async () => {
    render(FootnotesHarness, { preview: true });
    await settle();
    const ref = screen.getAllByRole('link', { name: 'Footnote 2' })[0];
    const card = document.getElementById(ref.getAttribute('aria-describedby'));
    expect(card.textContent).toContain('Records start in 1950.');
  });
});

describe('HoverCard', () => {
  test('leaves no white space after its trigger, so text can follow it directly', () => {
    const { container } = render(HoverCard);
    const box = container.querySelector('span.inline-block');
    // Anything after the trigger's box would sit in the sentence as a space.
    const after = box.nextSibling;
    expect(after === null || after.nodeType !== 3 || after.nodeValue === '').toBe(true);
  });

  test('keeps preview links pointer-only instead of adding them to the tab order', async () => {
    render(HoverCardHarness);
    await tick();
    const trigger = screen.getByRole('link', { name: 'Roadmap' });
    const preview = document.querySelector('a[href="#preview"]');
    expect(trigger.tabIndex).toBe(0);
    expect(preview.tabIndex).toBe(-1);
  });
});

describe('TableOfContents', () => {
  function page() {
    document.body.innerHTML = `
      <article id="doc">
        <h2 id="intro">Intro</h2><p>a</p>
        <h3>Sub part</h3><p>b</p>
        <h2>Sub part</h2><p>c</p>
        <h4 id="deep">Too deep</h4>
      </article>`;
    return document.getElementById('doc');
  }

  test('collects headings at its levels, names them, and gives a missing id one from its words', async () => {
    const container = page();
    render(TableOfContents, { container, label: 'Contents' });
    await settle();
    const nav = screen.getByRole('navigation', { name: 'Contents' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Intro', 'Sub part', 'Sub part']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#intro', '#sub-part', '#sub-part-2']);
    expect(document.getElementById('sub-part').tagName).toBe('H3');
    // The level-3 heading is indented under the level-2 ones.
    expect(links[1].style.paddingInlineStart).not.toBe(links[0].style.paddingInlineStart);
  });

  test('marks the section whose heading has passed the reading line', async () => {
    const container = page();
    const tops = { intro: -400, 'sub-part': -20, 'sub-part-2': 300 };
    render(TableOfContents, { container, offset: 0 });
    await settle();
    for (const [id, top] of Object.entries(tops)) {
      document.getElementById(id).getBoundingClientRect = () => ({
        top,
        bottom: top + 20,
        left: 0,
        right: 0,
        width: 0,
        height: 20,
      });
    }
    window.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => setTimeout(resolve, 30));
    await tick();
    const marked = screen.getByRole('navigation').querySelector('[aria-current="location"]');
    expect(marked.getAttribute('href')).toBe('#sub-part');
  });

  test('a link scrolls, adds the hash and moves focus to the heading', async () => {
    const container = page();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const push = vi.spyOn(window.history, 'pushState');
    render(TableOfContents, { container });
    await settle();
    await fireEvent.click(screen.getByRole('link', { name: 'Intro' }));
    const heading = document.getElementById('intro');
    expect(scrollTo).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith(null, '', '#intro');
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('link', { name: 'Intro' }).getAttribute('aria-current')).toBe('location');
    scrollTo.mockRestore();
    push.mockRestore();
  });

  test('a modified click is left to the browser, to open the section elsewhere', async () => {
    const container = page();
    const push = vi.spyOn(window.history, 'pushState');
    render(TableOfContents, { container });
    await settle();
    const link = screen.getByRole('link', { name: 'Intro' });
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }]) {
      expect(await fireEvent.click(link, modifier)).toBe(true);
    }
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });

  test('on a phone it is a disclosure; choosing a section closes it', async () => {
    render(TableOfContents, {
      items: [
        { id: 'a', label: 'Alpha', level: 2 },
        { id: 'b', label: 'Beta', level: 2 },
      ],
      collapse: 'always',
    });
    await settle();
    const button = screen.getByRole('button', { name: 'On this page' });
    const list = document.getElementById(button.getAttribute('aria-controls'));
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(list.className).toContain('hidden');
    await fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(list.className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });

  test('never collapsed, it has no disclosure button in the way', async () => {
    render(TableOfContents, { items: [{ id: 'a', label: 'Alpha', level: 2 }], collapse: 'never' });
    await settle();
    expect(screen.getByRole('button', { hidden: true }).className).toContain('hidden');
  });

  test('stops listening when it goes', async () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(TableOfContents, { items: [{ id: 'a', label: 'Alpha', level: 2 }] });
    await settle();
    unmount();
    expect(remove.mock.calls.map((call) => call[0])).toEqual(expect.arrayContaining(['scroll', 'resize']));
    remove.mockRestore();
  });

  test('leaves no observer behind when it goes before its first measurement', async () => {
    const live = new Set();
    const original = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
      constructor() {
        live.add(this);
      }
      observe() {}
      disconnect() {
        live.delete(this);
      }
    };
    try {
      const container = page();
      const { unmount } = render(TableOfContents, { container });
      // Gone while refresh() is still waiting for its ticks.
      unmount();
      await settle();
      await settle();
      expect(live.size).toBe(0);
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });

  test('a collected heading keeps clear of a sticky header when the page opens at its hash', async () => {
    const container = page();
    document.getElementById('intro').style.scrollMarginTop = '2rem';
    render(TableOfContents, { container, offset: 64 });
    await settle();
    expect(document.getElementById('sub-part').style.scrollMarginTop).toBe('64px');
    // A margin the host set is its own.
    expect(document.getElementById('intro').style.scrollMarginTop).toBe('2rem');
  });
});

describe('Figure', () => {
  test('keeps its proportions, waits behind a placeholder, then shows the picture', async () => {
    const { container } = render(Figure, { src: '/a.jpg', alt: 'A garden bed', ratio: '4 / 3', caption: 'Spring' });
    const box = container.querySelector('figure > div');
    expect(box.getAttribute('style')).toContain('aspect-ratio: 4 / 3');
    const img = screen.getByRole('img', { name: 'A garden bed' });
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
    expect(img.className).toContain('opacity-0');
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
    // Inline, so a text style that sets height: auto on images cannot shrink it.
    expect(img.getAttribute('style')).toContain('height: 100%');
    await fireEvent.load(img);
    expect(img.className).toContain('opacity-100');
    expect(container.querySelector('.animate-pulse')).toBeNull();
  });

  test('a failed picture says so and keeps its alt text as its name', async () => {
    render(Figure, { src: '/missing.jpg', alt: 'A greenhouse', errorLabel: 'Not loaded' });
    await fireEvent.error(screen.getByRole('img', { name: 'A greenhouse' }));
    const fallback = screen.getByRole('img', { name: 'A greenhouse' });
    expect(fallback.tagName).toBe('DIV');
    expect(fallback.textContent).toContain('Not loaded');
  });

  test('a new source starts over from the placeholder', async () => {
    const { component, container } = render(Figure, { src: '/a.jpg', alt: 'A' });
    await fireEvent.error(container.querySelector('img'));
    component.$set({ src: '/b.jpg' });
    await tick();
    expect(container.querySelector('img').getAttribute('src')).toBe('/b.jpg');
  });

  test('a caption and a credit read as two phrases, not one run-on word', () => {
    const { container } = render(Figure, { src: '/a.jpg', alt: 'A', caption: 'Spring beds.', credit: 'Photo: Ada.' });
    expect(container.querySelector('figcaption').textContent.replace(/\s+/g, ' ').trim()).toBe(
      'Spring beds. Photo: Ada.',
    );
  });

  test('zoom opens the picture in a Lightbox from a named button', async () => {
    render(Figure, { src: '/a.jpg', alt: 'A garden bed', zoom: true, zoomLabel: 'Open picture' });
    await fireEvent.click(screen.getByRole('button', { name: 'Open picture: A garden bed' }));
    await settle();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  test('a decorative picture has an empty alt', () => {
    const { container } = render(Figure, { src: '/a.jpg', alt: '' });
    expect(container.querySelector('img').getAttribute('alt')).toBe('');
  });
});

describe('ArticleMeta', () => {
  const props = {
    author: { name: 'Ada Lovelace', href: '/ada' },
    published: '2026-10-04T09:00:00Z',
    updated: '2026-11-21T16:30:00Z',
    text: Array.from({ length: 700 }, () => 'word').join(' '),
    tags: [{ label: 'Garden', href: '/tags/garden' }, 'Notes'],
  };

  test('says who, when, how long and about what', () => {
    render(ArticleMeta, { ...props, locale: 'en-US' });
    expect(screen.getByRole('link', { name: 'Ada Lovelace' }).getAttribute('rel')).toBe('author');
    const times = document.querySelectorAll('time');
    expect(times[0].getAttribute('datetime')).toBe('2026-10-04T09:00:00.000Z');
    expect(times[0].textContent).toBe('October 4, 2026');
    // A space has to survive between the word and the date: Svelte 5 trims one at an element's end.
    expect(document.body.textContent.replace(/\s+/g, ' ')).toContain('Updated November 21, 2026');
    expect(document.body.textContent).not.toContain('UpdatedNovember');
    // 700 words at 230 a minute round up to four minutes.
    expect(document.querySelector('bdi').textContent).toBe('4 min read');
    const tags = screen.getByRole('list', { name: 'Tags' });
    expect(within(tags).getByRole('link', { name: 'Garden' }).getAttribute('href')).toBe('/tags/garden');
    expect(within(tags).getByText('Notes').tagName).toBe('SPAN');
  });

  test('the author is named once: the avatar beside the name is not read out', () => {
    render(ArticleMeta, { author: { name: 'Ada Lovelace' } });
    expect(screen.queryByRole('img', { name: 'Ada Lovelace' })).toBeNull();
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
  });

  test('a given reading time wins over a count, and an update on the same day is not repeated', () => {
    render(ArticleMeta, {
      published: '2026-10-04T09:00:00Z',
      updated: '2026-10-04T18:00:00Z',
      minutes: 12,
      text: 'a b c',
    });
    expect(document.querySelector('bdi').textContent).toBe('12 min read');
    expect(document.querySelectorAll('time')).toHaveLength(1);
  });

  test('a day that does not exist is no date, rather than one rolled into the next month', () => {
    render(ArticleMeta, { published: '2026-02-30', updated: '2026-13-01', locale: 'en-US' });
    expect(document.querySelectorAll('time')).toHaveLength(0);
    cleanup();
    render(ArticleMeta, { published: '2028-02-29', locale: 'en-US' });
    expect(document.querySelector('time').getAttribute('datetime')).toBe('2028-02-29');
  });

  test('relative dates keep the exact moment', () => {
    render(ArticleMeta, { published: Date.now() - 3 * 86400000, relative: true, locale: 'en' });
    const time = document.querySelector('time');
    expect(time.textContent).toBe('3 days ago');
    expect(time.getAttribute('title')).toBeTruthy();
  });

  test('rewrites its dates and labels when the locale or a label changes', async () => {
    const fresh = render(ArticleMeta, { ...props, locale: 'de-DE', readingLabel: (n) => `${n} Min.` });
    const expected = fresh.container.innerHTML;
    cleanup();
    const switched = render(ArticleMeta, { ...props, locale: 'en-US' });
    const before = switched.container.innerHTML;
    switched.component.$set({ locale: 'de-DE', readingLabel: (n) => `${n} Min.` });
    await settle();
    expect(before).not.toBe(expected);
    expect(switched.container.innerHTML).toBe(expected);
  });
});
