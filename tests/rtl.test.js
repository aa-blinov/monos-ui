import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { isRtl, logicalKey, placeNextTo } from '../src/floating.js';
import Tabs from '../src/components/Tabs.svelte';
import TreeView from '../src/components/TreeView.svelte';
import Switch from '../src/components/Switch.svelte';
import CommentThread from '../src/components/CommentThread.svelte';
import AttachmentCard from '../src/components/AttachmentCard.svelte';
import RelativeTime from '../src/components/RelativeTime.svelte';
import Stat from '../src/components/Stat.svelte';
import TextField from '../src/components/TextField.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('dir');
});

describe('reading direction', () => {
  test('the arrows swap only in right-to-left text', () => {
    document.body.innerHTML = '<div dir="rtl"><button id="r"></button></div><button id="l"></button>';
    const rtlButton = document.getElementById('r');
    const ltrButton = document.getElementById('l');
    expect(isRtl(rtlButton)).toBe(true);
    expect(isRtl(ltrButton)).toBe(false);
    expect(logicalKey({ key: 'ArrowLeft', currentTarget: rtlButton })).toBe('ArrowRight');
    expect(logicalKey({ key: 'ArrowRight', currentTarget: rtlButton })).toBe('ArrowLeft');
    expect(logicalKey({ key: 'ArrowUp', currentTarget: rtlButton })).toBe('ArrowUp');
    expect(logicalKey({ key: 'ArrowLeft', currentTarget: ltrButton })).toBe('ArrowLeft');
    // A listener on the window reads the page.
    document.documentElement.setAttribute('dir', 'rtl');
    expect(logicalKey({ key: 'ArrowLeft', currentTarget: window, target: window })).toBe('ArrowRight');
  });

  test('a submenu opens to the left and a menu lines up with the right edge', () => {
    const rect = { left: 600, right: 800, top: 100, bottom: 130, width: 200, height: 30 };
    expect(placeNextTo(rect, 224, 200, { side: 'right', rtl: true }).left).toBe(600 - 8 - 224);
    expect(placeNextTo(rect, 224, 200, { side: 'bottom', align: 'start', rtl: true }).left).toBe(800 - 224);
    expect(placeNextTo(rect, 224, 200, { side: 'bottom', align: 'start' }).left).toBe(600);
  });

  test('tabs step forward with the left arrow in right-to-left text', async () => {
    render(DirHarness, {
      props: {
        component: Tabs,
        props: {
          items: [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
            { id: 'c', label: 'C' },
          ],
          value: 'a',
          label: 'Views',
        },
      },
    });
    await fireEvent.keyDown(screen.getByRole('tab', { name: 'A' }), { key: 'ArrowLeft' });
    await tick();
    // In left-to-right text the same key would wrap back to C.
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'B' }));
  });

  test('a tree opens with the left arrow in right-to-left text', async () => {
    render(DirHarness, {
      props: {
        component: TreeView,
        props: { items: [{ id: 'a', label: 'Alpha', children: [{ id: 'a1', label: 'Apple' }] }], label: 'Files' },
      },
    });
    const alpha = screen.getByRole('treeitem', { name: 'Alpha' });
    await fireEvent.keyDown(alpha, { key: 'ArrowLeft' });
    expect(alpha.getAttribute('aria-expanded')).toBe('true');
    await fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    expect(alpha.getAttribute('aria-expanded')).toBe('false');
  });

  // A physical side has to be a choice the component states, never an accident:
  // new class lists use start and end so they mirror in right-to-left text.
  test('components write sides as start and end', () => {
    const physical =
      /(?:^|[\s"'{`:])-?(?:[mp][lr]-[\w./[\]%-]+|(?:left|right)-(?!1\/2\b)[\w./[\]%-]+|border-[lr](?:-[\w-]+)?|rounded-[lr]-[\w-]+|text-(?:left|right))(?=[\s"'}`]|$)/;
    // Physical on purpose: a code block, a device bezel, a mind map canvas and a
    // colour field never mirror; Drawer, Fab and Toaster take a physical side.
    const allowed = ['CodeBlock', 'DeviceFrame', 'MindMap', 'ColorPanel', 'Drawer', 'Fab', 'Toaster'];
    const offenders = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (entry.name.endsWith('.svelte') && !allowed.includes(entry.name.replace('.svelte', ''))) {
          fs.readFileSync(file, 'utf-8')
            .split('\n')
            .forEach((line, index) => {
              const text = line.trim();
              if (/^(\*|\/\/|\/\*|<!--)/.test(text)) return;
              if (physical.test(line)) offenders.push(`${path.relative(root, file)}:${index + 1}`);
            });
        }
      }
    };
    walk(path.join(root, 'src', 'components'));
    expect(offenders).toEqual([]);
  });

  test('a relative time and a signed change keep their order inside right-to-left text', () => {
    const { container } = render(DirHarness, {
      props: { component: RelativeTime, props: { date: Date.now() - 3 * 3600 * 1000, locale: 'en', live: false } },
    });
    expect(container.querySelector('time').getAttribute('dir')).toBe('auto');
    cleanup();
    const stat = render(DirHarness, {
      props: { component: Stat, props: { label: 'Storage', value: '3.6', delta: 6 } },
    });
    expect(stat.container.querySelector('bdi').textContent).toBe('+6%');
  });

  // An English sentence on a right-to-left page moved its full stop to the start;
  // a dir on the line itself fixed that but aligned it away from its label.
  test('a field’s hint and error keep their own direction', () => {
    const { container } = render(DirHarness, {
      props: {
        component: TextField,
        props: { label: 'Email', hint: 'We never share it.', error: 'Enter your email.' },
      },
    });
    const lines = [...container.querySelectorAll('p')];
    expect(lines.map((line) => line.textContent)).toEqual(['Enter your email.']);
    // The line keeps the page's direction, so it lines up with the label; only the words are isolated.
    expect(lines.every((line) => !line.hasAttribute('dir') && line.firstElementChild?.tagName === 'BDI')).toBe(true);
  });

  test('every component isolates the words of its hint and error lines', () => {
    const offenders = [];
    for (const name of fs.readdirSync(path.join(root, 'src', 'components'))) {
      if (!name.endsWith('.svelte')) continue;
      const source = fs.readFileSync(path.join(root, 'src', 'components', name), 'utf-8');
      for (const line of source.split('\n')) {
        if (
          /<p\b[^>]*>\{(error|hint|linkError)\}<\/p>/.test(line) &&
          !line.includes('sr-only') &&
          !line.includes('dir="auto"')
        ) {
          offenders.push(`${name}: ${line.trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  // The knob starts at the start edge in both directions, so its travel has
  // to mirror too; a physical translate-x pushed it outside the track in RTL.
  test('a switch knob travels back in right-to-left text', async () => {
    const checked = render(Switch, { props: { checked: true } });
    const knob = checked.container.querySelector('[role="switch"] > span > span');
    expect(knob.className).toContain('translate-x-4');
    expect(knob.className).toContain('rtl:-translate-x-4');
    cleanup();
    const off = render(Switch, { props: { checked: false } });
    expect(off.container.querySelector('[role="switch"] > span > span').className).toContain('rtl:-translate-x-0.5');
  });

  // A truncated line in the page direction clips the start of opposite-direction
  // words instead of their end, so the words carry their own direction.
  test('truncated words carry their own direction', async () => {
    const thread = render(CommentThread, {
      props: {
        comments: [
          { id: 'a', author: { name: 'Ana Duarte' }, body: 'First line.', createdAt: Date.now() - 1000 },
          {
            id: 'b',
            author: { name: 'Lea Martin' },
            body: 'Typo in "Campanha": it takes a tilde.',
            createdAt: Date.now() - 2000,
            resolved: true,
          },
        ],
      },
    });
    const lines = [...thread.container.querySelectorAll('li .truncate')].filter((line) => !line.closest('button'));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => line.getAttribute('dir') === 'auto')).toBe(true);
    cleanup();
    const card = render(AttachmentCard, {
      props: { name: 'kitchen-garden-planting-plan-spring-final.pdf', size: 2048, type: 'application/pdf' },
    });
    expect(card.container.querySelector('[data-part="stem"]').getAttribute('dir')).toBe('auto');
  });

  // A file name is one LTR word: on a right-to-left page the page direction
  // would put the extension before the stem and mirror the byte size.
  test('an attachment name keeps its stem before its extension', async () => {
    const card = render(AttachmentCard, {
      props: { name: 'kitchen-garden-planting-plan-spring-final.pdf', size: 2048, type: 'application/pdf' },
    });
    const line = card.container.querySelector('[data-part="stem"]').parentElement;
    expect(line.getAttribute('dir')).toBe('ltr');
    // The second line keeps its own order too: "2.3 MB" must not read as "MB 2.3".
    const meta = [...card.container.querySelectorAll('bdi')].find((node) => node.textContent.includes('kB'));
    expect(meta).toBeTruthy();
    expect(meta.textContent).toBe('2 kB');
  });
});
