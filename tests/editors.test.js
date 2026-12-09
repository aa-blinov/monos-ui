import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { diffLines, diffStats, foldUnchanged, pairLines } from '../src/diff.js';
import {
  continueList,
  indentList,
  insertLink,
  replacement,
  toggleCodeBlock,
  toggleLinePrefix,
  toggleWrap,
} from '../src/markdown-edit.js';
import { safeHref, sanitizeHtml, textToHtml } from '../src/rich-text.js';
import CommentThread from '../src/components/CommentThread.svelte';
import DiffView from '../src/components/DiffView.svelte';
import MarkdownEditor from '../src/components/MarkdownEditor.svelte';
import RichTextEditor from '../src/components/RichTextEditor.svelte';

afterEach(() => cleanup());

// The selection is written with guillemets: `a «b» c` selects b; `a | c` is a caret.
function at(marked) {
  if (marked.includes('|')) {
    const start = marked.indexOf('|');
    return { text: marked.replace('|', ''), start, end: start };
  }
  const start = marked.indexOf('«');
  const end = marked.indexOf('»') - 1;
  return { text: marked.replace('«', '').replace('»', ''), start, end };
}
function show({ text, start, end }) {
  return start === end
    ? `${text.slice(0, start)}|${text.slice(start)}`
    : `${text.slice(0, start)}«${text.slice(start, end)}»${text.slice(end)}`;
}

describe('Markdown edits', () => {
  test('wrapping marks a selection, and a second press takes the mark off', () => {
    const once = toggleWrap(at('say «hello» now'), '**');
    expect(show(once)).toBe('say **«hello»** now');
    expect(show(toggleWrap(once, '**'))).toBe('say «hello» now');
    expect(show(toggleWrap(at('say «**hello**» now'), '**'))).toBe('say «hello» now');
    expect(show(toggleWrap(at('a | b'), '_'))).toBe('a _|_ b');
  });

  test('a link selects its address placeholder, or puts the caret in the brackets', () => {
    const linked = insertLink(at('see «docs» here'));
    expect(linked.text).toBe('see [docs](https://) here');
    expect(linked.text.slice(linked.start, linked.end)).toBe('https://');
    expect(show(insertLink(at('x |')))).toBe('x [|](https://)');
  });

  test('a line prefix goes on every selected line and comes off when all have it', () => {
    const listed = toggleLinePrefix(at('«one\ntwo»'), '- ');
    expect(listed.text).toBe('- one\n- two');
    expect(toggleLinePrefix(listed, '- ').text).toBe('one\ntwo');
    expect(toggleLinePrefix(at('«a\nb\nc»'), '1. ').text).toBe('1. a\n2. b\n3. c');
    // Another block prefix is traded, not stacked.
    expect(toggleLinePrefix(at('## Ti|tle'), '> ').text).toBe('> Title');
    expect(show(toggleLinePrefix(at('Ti|tle'), '## '))).toBe('## Ti|tle');
  });

  test('a code block fences the selected lines and unfences them', () => {
    const fenced = toggleCodeBlock(at('«let a = 1;»'));
    expect(fenced.text).toBe('```\nlet a = 1;\n```');
    expect(toggleCodeBlock({ ...fenced, start: 0, end: fenced.text.length }).text).toBe('let a = 1;');
    expect(show(toggleCodeBlock(at('|')))).toBe('```\n|\n```');
  });

  test('Enter continues a list, counts up, unticks a task, and ends on an empty item', () => {
    expect(show(continueList(at('- milk|')))).toBe('- milk\n- |');
    expect(show(continueList(at('  9. nine|')))).toBe('  9. nine\n  10. |');
    expect(show(continueList(at('- [x] done|')))).toBe('- [x] done\n- [ ] |');
    expect(show(continueList(at('> quote|')))).toBe('> quote\n> |');
    expect(show(continueList(at('- milk\n- |')))).toBe('- milk\n|');
    expect(continueList(at('plain|'))).toBeNull();
  });

  test('Tab moves list items only; elsewhere Tab is left to leave the field', () => {
    expect(show(indentList(at('- a|')))).toBe('  - a|');
    expect(show(indentList(at('  - a|'), true))).toBe('- a|');
    expect(indentList(at('plain|'))).toBeNull();
    expect(indentList(at('«- a\n- b»')).text).toBe('  - a\n  - b');
  });

  test('the replacement is the smallest changed range', () => {
    expect(replacement('say hello now', 'say hello, world, now')).toEqual({ from: 9, to: 9, insert: ', world,' });
    expect(replacement('say hello now', 'say **hello** now')).toEqual({ from: 4, to: 9, insert: '**hello**' });
    expect(replacement('abc', 'abc')).toEqual({ from: 3, to: 3, insert: '' });
    expect(replacement('one two', 'one')).toEqual({ from: 3, to: 7, insert: '' });
  });
});

describe('MarkdownEditor', () => {
  test('a toolbar button formats the selection and reports the value', async () => {
    const { component } = render(MarkdownEditor, { label: 'Notes', value: 'say hello' });
    const input = vi.fn();
    component.$on('input', input);
    const area = screen.getByRole('textbox', { name: 'Notes' });
    area.setSelectionRange(4, 9);
    await fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(area.value).toBe('say **hello**');
    expect(area.value.slice(area.selectionStart, area.selectionEnd)).toBe('hello');
    expect(input).toHaveBeenCalled();
  });

  test('the toolbar is one named stop with every button named', () => {
    render(MarkdownEditor, { label: 'Notes' });
    const toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Bold',
      'Italic',
      'Code',
      'Link',
      'Heading',
      'Bulleted list',
      'Numbered list',
      'Quote',
      'Code block',
    ]);
  });

  test('mod+B, Enter in a list and Tab work from the keyboard', async () => {
    render(MarkdownEditor, { label: 'Notes', value: '- milk' });
    const area = screen.getByRole('textbox', { name: 'Notes' });
    area.setSelectionRange(6, 6);
    await fireEvent.keyDown(area, { key: 'Enter' });
    expect(area.value).toBe('- milk\n- ');
    await fireEvent.keyDown(area, { key: 'Tab' });
    expect(area.value).toBe('- milk\n  - ');
    area.value = 'go';
    area.setSelectionRange(0, 2);
    await fireEvent.keyDown(area, { key: 'b', ctrlKey: true });
    expect(area.value).toBe('**go**');
  });

  test('Tab outside a list is not taken, so focus can leave', async () => {
    render(MarkdownEditor, { label: 'Notes', value: 'plain' });
    const area = screen.getByRole('textbox', { name: 'Notes' });
    area.setSelectionRange(5, 5);
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    area.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  test('Preview shows what render returns, and the textarea still sends the value', async () => {
    const render_ = vi.fn((text) => `<p>${text.toUpperCase()}</p>`);
    const { container } = render(MarkdownEditor, { label: 'Notes', value: 'hi', name: 'body', render: render_ });
    const preview = screen.getByRole('tab', { name: 'Preview' });
    expect(preview.getAttribute('aria-selected')).toBe('false');
    await fireEvent.click(preview);
    expect(render_).toHaveBeenCalledWith('hi');
    expect(screen.getByRole('tabpanel', { name: 'Preview' }).textContent).toContain('HI');
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(container.querySelector('textarea[name="body"]').value).toBe('hi');
    await fireEvent.keyDown(preview, { key: 'ArrowLeft' });
    await tick();
    expect(screen.getByRole('tab', { name: 'Write' }).getAttribute('aria-selected')).toBe('true');
  });

  test('without render there are no tabs', () => {
    render(MarkdownEditor, { label: 'Notes' });
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});

describe('the rich text cleaner', () => {
  test('keeps the editor tags and drops every attribute', () => {
    expect(sanitizeHtml('<p class="x" style="color:red" onclick="go()">Hi <strong data-a="1">there</strong></p>')).toBe(
      '<p>Hi <strong>there</strong></p>',
    );
  });

  test('renames b, i, h1 and the low headings, and turns a div into a paragraph', () => {
    expect(sanitizeHtml('<h1>T</h1><h5>S</h5><div><b>B</b> <i>I</i></div>')).toBe(
      '<h2>T</h2><h3>S</h3><p><strong>B</strong> <em>I</em></p>',
    );
  });

  test('drops scripts, styles, frames, forms and pictures with what is inside them', () => {
    const dirty =
      '<p>a</p><script>alert(1)</script><style>p{}</style><iframe src="x"></iframe><img src=x onerror=alert(2)><svg><script>alert(3)</script></svg><form><input value="x"><button>b</button></form><p>b</p>';
    expect(sanitizeHtml(dirty)).toBe('<p>a</p><p>b</p>');
  });

  test('unwraps tags it does not know and keeps their words', () => {
    expect(sanitizeHtml('<p><span style="x">one</span> <font>two</font> <u>three</u></p>')).toBe(
      '<p>one two three</p>',
    );
  });

  test('a link keeps only a safe address and gets a rel', () => {
    expect(sanitizeHtml('<a href="https://ok.example/a?b=1" target="_blank">ok</a>')).toBe(
      '<a href="https://ok.example/a?b=1" rel="noopener noreferrer nofollow">ok</a>',
    );
    for (const bad of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'java\tscript:alert(1)',
      ' javascript:x',
      'data:text/html,x',
      'vbscript:x',
      '//evil.example',
      '/relative',
    ]) {
      expect(sanitizeHtml(`<a href="${bad}">x</a>`), bad).toBe('x');
    }
  });

  test('safe addresses: http, https and mailto, and a bare domain gets https', () => {
    expect(safeHref('mailto:ana@example.com')).toBe('mailto:ana@example.com');
    expect(safeHref('example.org/notes')).toBe('https://example.org/notes');
    expect(safeHref('http:')).toBeNull();
    expect(safeHref('')).toBeNull();
    expect(safeHref('notes')).toBeNull();
  });

  test('comments go and text stays text', () => {
    expect(sanitizeHtml('<p>a<!-- secret -->b &lt;tag&gt;</p>')).toBe('<p>ab &lt;tag&gt;</p>');
  });

  test('blocks do not nest inside paragraphs, and a stray list item becomes a paragraph', () => {
    expect(sanitizeHtml('<p>a<h2>b</h2></p>')).toBe('<p>a</p><h2>b</h2>');
    expect(sanitizeHtml('<li>loose</li>')).toBe('<p>loose</p>');
    expect(sanitizeHtml('<ul><li>a</li><li>b</li></ul>')).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  test('an empty editor reports an empty string', () => {
    expect(sanitizeHtml('<p><br></p>')).toBe('');
    expect(sanitizeHtml('<p><strong></strong></p>')).toBe('');
    expect(sanitizeHtml('')).toBe('');
  });

  test('plain text becomes paragraphs and line breaks, escaped', () => {
    expect(textToHtml('one\ntwo\n\n<three>')).toBe('<p>one<br>two</p><p>&lt;three&gt;</p>');
  });
});

describe('RichTextEditor', () => {
  test('a labelled multi-line text box holding the cleaned value', async () => {
    const { component } = render(RichTextEditor, {
      label: 'Minutes',
      value: '<p onclick="x()">Hi <b>all</b></p><script>bad()</script>',
      name: 'minutes',
    });
    const box = screen.getByRole('textbox', { name: 'Minutes' });
    expect(box.getAttribute('aria-multiline')).toBe('true');
    expect(box.getAttribute('contenteditable')).toBe('true');
    expect(box.innerHTML).toBe('<p>Hi <strong>all</strong></p>');
    await tick();
    expect(document.querySelector('input[type="hidden"][name="minutes"]').value).toBe('<p>Hi <strong>all</strong></p>');
    component.$set({ value: '<h2>New</h2>' });
    await tick();
    expect(box.innerHTML).toBe('<h2>New</h2>');
  });

  test('typing reports a cleaned value', async () => {
    const { component } = render(RichTextEditor, { label: 'Minutes' });
    const input = vi.fn();
    component.$on('input', input);
    const box = screen.getByRole('textbox', { name: 'Minutes' });
    box.innerHTML = '<div style="color:red">typed <span>text</span></div>';
    await fireEvent.input(box);
    expect(input.mock.calls.at(-1)[0].detail).toBe('<p>typed text</p>');
  });

  test('a paste is cleaned before it goes in', async () => {
    render(RichTextEditor, { label: 'Minutes' });
    const box = screen.getByRole('textbox', { name: 'Minutes' });
    const exec = vi.fn(() => true);
    const original = document.execCommand;
    document.execCommand = exec;
    const event = new Event('paste', { bubbles: true, cancelable: true });
    event.clipboardData = {
      getData: (type) => (type === 'text/html' ? '<p>ok<script>alert(1)</script><img src=x onerror=a()></p>' : ''),
    };
    box.dispatchEvent(event);
    document.execCommand = original;
    expect(event.defaultPrevented).toBe(true);
    expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p>ok</p>');
  });

  test('the toolbar names every control and the link opens an address field', async () => {
    render(RichTextEditor, { label: 'Minutes' });
    const toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
    const names = within(toolbar)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      'Bold',
      'Italic',
      'Code',
      'Link',
      'Heading',
      'Subheading',
      'Bulleted list',
      'Numbered list',
      'Quote',
    ]);
    expect(within(toolbar).getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(within(toolbar).getByRole('button', { name: 'Link' }));
    await tick();
    const field = screen.getByLabelText('Address');
    await fireEvent.input(field, { target: { value: 'javascript:alert(1)' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Use an http, https or mailto address')).toBeTruthy();
  });

  test('a link inserted at a collapsed caret escapes quotes in its address', async () => {
    render(RichTextEditor, { label: 'Minutes' });
    const box = screen.getByRole('textbox', { name: 'Minutes' });
    box.focus();
    const range = document.createRange();
    range.selectNodeContents(box);
    range.collapse(true);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    const exec = vi.fn(() => true);
    const original = document.execCommand;
    document.execCommand = exec;
    await fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    await tick();
    await fireEvent.input(screen.getByLabelText('Address'), {
      target: { value: 'https://example.com/" onmouseover="alert(1)' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    document.execCommand = original;
    const call = exec.mock.calls.find(([command]) => command === 'insertHTML');
    expect(call?.[2]).toContain('&quot;');
    expect(call?.[2]).not.toContain(' onmouseover="');
  });

  test('the placeholder shows only while empty', async () => {
    const { container, component } = render(RichTextEditor, { label: 'Minutes', placeholder: 'Write here' });
    expect(container.textContent).toContain('Write here');
    component.$set({ value: '<p>x</p>' });
    await tick();
    expect(container.textContent).not.toContain('Write here');
  });
});

describe('CommentThread', () => {
  const now = Date.now();
  const comments = [
    {
      id: 'a',
      author: { name: 'Ana' },
      body: 'First line\nsecond line',
      createdAt: now - 60000,
      replies: [{ id: 'a1', author: { name: 'Tom' }, body: 'Agreed', createdAt: now }],
    },
    { id: 'b', author: { name: 'Lea' }, body: 'Fixed typo', createdAt: now, resolved: true },
  ];

  test('comments are articles named by their author, replies nested one level', () => {
    render(CommentThread, { comments });
    const region = screen.getByRole('region', { name: 'Comments' });
    expect(within(region).getByRole('article', { name: 'Ana' })).toBeTruthy();
    expect(within(region).getByRole('article', { name: 'Tom' })).toBeTruthy();
    expect(within(region).getByRole('list', { name: 'Replies' })).toBeTruthy();
  });

  test('a resolved thread folds to one line and opens on request', async () => {
    render(CommentThread, { comments });
    expect(screen.queryByRole('article', { name: 'Lea' })).toBeNull();
    const show = screen.getByRole('button', { name: 'Show: Lea, Resolved' });
    expect(show.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(show);
    expect(screen.getByRole('article', { name: 'Lea' })).toBeTruthy();
  });

  test('a new comment is sent with mod+Enter and the box empties', async () => {
    const { component } = render(CommentThread, { comments: [] });
    const submit = vi.fn();
    component.$on('submit', submit);
    expect(screen.getByText('No comments yet')).toBeTruthy();
    const box = screen.getByLabelText('Add a comment');
    await fireEvent.input(box, { target: { value: '  Looks good  ' } });
    expect(screen.getByRole('button', { name: 'Comment' }).disabled).toBe(false);
    await fireEvent.keyDown(box, { key: 'Enter', ctrlKey: true });
    expect(submit.mock.calls[0][0].detail).toEqual({ body: 'Looks good' });
    expect(box.value).toBe('');
  });

  test('a reply goes to the top comment; Escape closes the box and returns focus', async () => {
    const { component } = render(CommentThread, { comments });
    const reply = vi.fn();
    component.$on('reply', reply);
    await fireEvent.click(screen.getByRole('button', { name: 'Reply: Ana' }));
    await tick();
    const field = screen.getByLabelText('Reply: Ana');
    expect(document.activeElement).toBe(field);
    await fireEvent.input(field, { target: { value: 'Me too' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    expect(reply.mock.calls[0][0].detail).toEqual({ id: 'a', body: 'Me too' });

    await fireEvent.click(screen.getByRole('button', { name: 'Reply: Ana' }));
    await tick();
    await fireEvent.keyDown(screen.getByLabelText('Reply: Ana'), { key: 'Escape' });
    await tick();
    await tick();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Reply: Ana' }));
  });

  test('resolving dispatches and is announced', async () => {
    const { component, container } = render(CommentThread, { comments });
    const resolve = vi.fn();
    component.$on('resolve', resolve);
    await fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(resolve.mock.calls[0][0].detail).toEqual({ id: 'a', resolved: true });
    await vi.waitFor(() => expect(container.querySelector('[role="status"]').textContent).toContain('Thread resolved'));
  });
});

describe('line diff', () => {
  test('finds the added and removed lines with their numbers', () => {
    const lines = diffLines('a\nb\nc', 'a\nB\nc\nd');
    expect(lines.map((line) => `${line.type[0]}${line.old ?? '-'}${line.new ?? '-'}:${line.text}`)).toEqual([
      'e11:a',
      'r2-:b',
      'a-2:B',
      'e33:c',
      'a-4:d',
    ]);
    expect(diffStats(lines)).toEqual({ added: 2, removed: 1 });
  });

  test('empty and identical texts', () => {
    expect(diffLines('', '')).toEqual([]);
    expect(diffLines('', 'x')).toEqual([{ type: 'add', text: 'x', old: null, new: 1 }]);
    expect(diffStats(diffLines('same\ntext', 'same\ntext'))).toEqual({ added: 0, removed: 0 });
    expect(diffLines('a\r\nb', 'a\nb').every((line) => line.type === 'equal')).toBe(true);
  });

  test('unchanged runs fold around changes, keeping the context', () => {
    const before = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n');
    const after = before.replace('line 10', 'line ten');
    const folded = foldUnchanged(diffLines(before, after), 2);
    const kinds = folded.map((line) => (line.type === 'skip' ? `skip${line.lines.length}` : line.type[0]));
    expect(kinds).toEqual(['skip7', 'e', 'e', 'r', 'a', 'e', 'e', 'skip8']);
    const opened = foldUnchanged(diffLines(before, after), 2, new Set([folded[0].id]));
    expect(opened.filter((line) => line.type === 'skip')).toHaveLength(1);
  });

  test('a short run is not folded behind a button that hides one line', () => {
    const folded = foldUnchanged(diffLines('a\nb\nc\nd\ne', 'a\nb\nX\nd\ne'), 1);
    expect(folded.filter((line) => line.type === 'skip')).toHaveLength(0);
  });

  test('split rows face each removal with an addition', () => {
    const rows = pairLines(diffLines('a\nb\nc', 'a\nx\ny\nc'));
    expect(rows.map((row) => `${row.left?.text ?? '_'}|${row.right?.text ?? '_'}`)).toEqual([
      'a|a',
      'b|x',
      '_|y',
      'c|c',
    ]);
  });

  test('very long texts fall back to replaced, not hang', () => {
    const many = (prefix) => Array.from({ length: 2500 }, (_, i) => `${prefix}${i}`).join('\n');
    const lines = diffLines(many('a'), many('b'));
    expect(diffStats(lines)).toEqual({ added: 2500, removed: 2500 });
  });
});

describe('DiffView', () => {
  test('a changed line is marked in words, not colour alone', () => {
    const { container } = render(DiffView, { before: 'one\ntwo', after: 'one\n2' });
    const region = screen.getByRole('region', { name: 'Changes' });
    expect(region.getAttribute('dir')).toBe('ltr');
    expect(region.tabIndex).toBe(0);
    const rows = [...container.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')]
        .map((td) => td.textContent.replace(/\s+/g, ''))
        .filter(Boolean)
        .join(' '),
    );
    expect(rows).toEqual(['1 1 one', '2 -removed two', '2 +added 2']);
    expect(container.querySelector('figcaption').textContent).toContain('1 added, 1 removed');
  });

  test('folded lines open from their button', async () => {
    const before = Array.from({ length: 12 }, (_, i) => `l${i}`).join('\n');
    const after = before.replace('l6', 'six');
    const { container } = render(DiffView, { props: { before, after, context: 1 } });
    const fold = screen.getByRole('button', { name: '5 unchanged lines' });
    await fireEvent.click(fold);
    expect(screen.queryByRole('button', { name: '5 unchanged lines' })).toBeNull();
    expect(container.querySelectorAll('tbody tr').length).toBeGreaterThan(8);
  });

  test('split puts the old text beside the new under column headings', () => {
    const { container } = render(DiffView, { props: { before: 'a\nb', after: 'a\nc', mode: 'split', context: null } });
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent.trim())).toEqual([
      'Old line',
      'Before',
      'New line',
      'After',
    ]);
    const cells = [...container.querySelectorAll('tbody tr')[1].querySelectorAll('td')].map((td) =>
      td.textContent.replace(/\s+/g, ''),
    );
    expect(cells).toEqual(['2', '-removed:b', '2', '+added:c']);
  });

  test('no change says so', () => {
    render(DiffView, { before: 'same', after: 'same' });
    expect(screen.getByText('No changes')).toBeTruthy();
  });
});
