import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import InlineEdit from '../src/components/InlineEdit.svelte';
import MentionTextarea from '../src/components/MentionTextarea.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// A start waits for the field to render and then focuses and selects it.
const settle = async () => {
  await tick();
  await tick();
};

describe('InlineEdit', () => {
  test('the read view is a button whose name says it can be edited', () => {
    render(InlineEdit, { value: 'Roadmap.md', editLabel: 'Rename' });
    const button = screen.getByRole('button', { name: /Roadmap\.md/ });
    expect(button.textContent).toContain('Rename');
  });

  test('F2 opens the field with the base name selected, Enter saves and focus returns', async () => {
    const { component } = render(InlineEdit, {
      value: 'Roadmap.md',
      label: 'Note name',
      selectBaseName: true,
      startOn: 'dblclick',
    });
    const save = vi.fn();
    component.$on('save', save);
    await fireEvent.keyDown(screen.getByRole('button'), { key: 'F2' });
    await settle();
    const input = screen.getByRole('textbox', { name: 'Note name' });
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 7]);
    await fireEvent.input(input, { target: { value: 'Plan.md' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    await settle();
    expect(save.mock.calls[0][0].detail).toEqual({ value: 'Plan.md', previous: 'Roadmap.md' });
    const button = screen.getByRole('button', { name: /Plan\.md/ });
    expect(document.activeElement).toBe(button);
  });

  test('a click starts editing and selects everything by default', async () => {
    render(InlineEdit, { value: 'Garden', label: 'Title' });
    await fireEvent.click(screen.getByRole('button'));
    await settle();
    const input = screen.getByRole('textbox');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 6]);
  });

  // Chrome sends focusout from a focused element as it leaves the page; jsdom
  // does not, so the test sends it the way a real mouse click causes it.
  test('a mouse click that focused the read button still opens the field', async () => {
    const { component } = render(InlineEdit, { value: 'Garden', label: 'Title' });
    const save = vi.fn();
    component.$on('save', save);
    const button = screen.getByRole('button');
    button.focus();
    button.addEventListener('click', () => button.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    await fireEvent.click(button);
    await settle();
    const input = screen.getByRole('textbox', { name: 'Title' });
    expect(document.activeElement).toBe(input);
    expect(save).not.toHaveBeenCalled();
  });

  test('a double-click start ignores a single click', async () => {
    render(InlineEdit, { value: 'Garden', startOn: 'dblclick' });
    await fireEvent.click(screen.getByRole('button'));
    await settle();
    expect(screen.queryByRole('textbox')).toBeNull();
    await fireEvent.dblClick(screen.getByRole('button'));
    await settle();
    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  test('Escape restores the text, keeps the key from the page and returns focus', async () => {
    const { component } = render(InlineEdit, { value: 'Garden' });
    const cancel = vi.fn();
    const save = vi.fn();
    component.$on('cancel', cancel);
    component.$on('save', save);
    await fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    await settle();
    const input = screen.getByRole('textbox');
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    await fireEvent.input(input, { target: { value: 'Weeds' } });
    await fireEvent.keyDown(input, { key: 'Escape' });
    await settle();
    document.removeEventListener('keydown', outer);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
    expect(outer).not.toHaveBeenCalled();
    const button = screen.getByRole('button', { name: /Garden/ });
    expect(document.activeElement).toBe(button);
  });

  test('an invalid name keeps the field open with an alert, also on blur', async () => {
    const validate = (text) => (text.includes('/') ? 'No slashes' : '');
    const { component } = render(InlineEdit, { value: 'Notes', required: true, validate, label: 'Name' });
    const save = vi.fn();
    component.$on('save', save);
    component.edit();
    await settle();
    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: '' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('alert').textContent).toBe('This cannot be empty');
    await fireEvent.input(input, { target: { value: 'a/b' } });
    expect(screen.getByRole('alert').textContent).toBe('No slashes');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    await fireEvent.focusOut(input, { relatedTarget: null });
    await settle();
    expect(screen.getByRole('textbox')).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(save).not.toHaveBeenCalled();
    await fireEvent.input(input, { target: { value: 'ab' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('leaving a valid field saves it', async () => {
    const { component } = render(InlineEdit, { value: 'Notes' });
    const save = vi.fn();
    component.$on('save', save);
    component.edit();
    await settle();
    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: 'Journal' } });
    await fireEvent.focusOut(input, { relatedTarget: document.body });
    await settle();
    expect(save.mock.calls[0][0].detail.value).toBe('Journal');
    expect(screen.getByRole('button', { name: /Journal/ })).toBeTruthy();
  });

  test('multiline keeps Enter for a new line and saves on Ctrl+Enter', async () => {
    const { component } = render(InlineEdit, { value: 'One', multiline: true, startOn: 'manual' });
    const save = vi.fn();
    component.$on('save', save);
    await fireEvent.keyDown(screen.getByRole('button'), { key: 'F2' });
    await settle();
    expect(screen.queryByRole('textbox')).toBeNull();
    component.edit();
    await settle();
    const field = screen.getByRole('textbox');
    expect(field.tagName).toBe('TEXTAREA');
    await fireEvent.keyDown(field, { key: 'Enter' });
    expect(save).not.toHaveBeenCalled();
    await fireEvent.input(field, { target: { value: 'One\nTwo' } });
    await fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true });
    expect(save.mock.calls[0][0].detail.value).toBe('One\nTwo');
  });

  test('the cancel button restores the text', async () => {
    const { component } = render(InlineEdit, { value: 'Rye', cancelLabel: 'Discard' });
    component.edit();
    await settle();
    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'Wheat' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    await settle();
    expect(screen.getByRole('button', { name: /Rye/ })).toBeTruthy();
  });
});

describe('MentionTextarea', () => {
  const notes = [
    { value: 'Roadmap', label: 'Roadmap' },
    { value: 'Rye bread', label: 'Rye bread' },
    { value: 'Garden plan', label: 'Garden plan' },
  ];
  const tags = [
    { value: 'garden', label: 'garden' },
    { value: 'work', label: 'work' },
  ];
  const people = [
    { value: 'Mira', label: 'Mira', description: 'Design' },
    { value: 'Theo', label: 'Theo' },
  ];
  const syncSuggest = (kind) => ({ link: notes, tag: tags, person: people })[kind];

  async function type(field, text) {
    await fireEvent.input(field, { target: { value: text } });
    await tick();
  }

  test('each trigger opens its own list', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox', { name: 'Body' });
    expect(field.getAttribute('aria-autocomplete')).toBe('list');
    await type(field, 'See [[');
    expect(screen.getByRole('listbox', { name: 'Notes' })).toBeTruthy();
    expect(field.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    await type(field, 'See #');
    expect(screen.getByRole('listbox', { name: 'Tags' })).toBeTruthy();
    await type(field, 'Ask @');
    expect(screen.getByRole('listbox', { name: 'People' })).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  test('a trigger inside a word stays text', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox');
    await type(field, 'mail me@');
    expect(screen.queryByRole('listbox')).toBeNull();
    await type(field, 'C#');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  test('filters loosely and marks the match, and announces the count', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox');
    await type(field, '[[ry');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0].querySelector('mark').textContent).toBe('Ry');
    expect(screen.getByRole('status').textContent).toBe('1 suggestion');
    await type(field, '[[');
    expect(screen.getByRole('status').textContent).toBe('3 suggestions');
    await type(field, '[[zzz');
    expect(screen.getByRole('status').textContent).toBe('No suggestions');
  });

  test('arrows move, Enter inserts the token and puts the caret after it', async () => {
    const { component } = render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const mention = vi.fn();
    component.$on('mention', mention);
    const field = screen.getByRole('textbox');
    await type(field, 'Plan [[');
    await fireEvent.keyDown(field, { key: 'ArrowDown' });
    const activeId = field.getAttribute('aria-activedescendant');
    expect(document.getElementById(activeId).textContent).toContain('Rye bread');
    expect(document.getElementById(activeId).getAttribute('aria-selected')).toBe('true');
    await fireEvent.keyDown(field, { key: 'Enter' });
    await tick();
    expect(field.value).toBe('Plan [[Rye bread]] ');
    expect(field.selectionStart).toBe(field.value.length);
    expect(mention.mock.calls[0][0].detail).toEqual({ kind: 'link', item: notes[1] });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(field.getAttribute('aria-activedescendant')).toBeNull();
  });

  test('Tab inserts a tag in the middle of the text and keeps what follows', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox');
    field.value = 'Sow #gar now';
    field.setSelectionRange(8, 8);
    await fireEvent.input(field);
    await tick();
    await fireEvent.keyDown(field, { key: 'Tab' });
    await tick();
    expect(field.value).toBe('Sow #garden now');
    expect(field.selectionStart).toBe(11);
  });

  test('clicking an option inserts a person', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox');
    await type(field, 'Ask @mi');
    // jsdom spaces the name around the highlight mark, so the row is found by its text.
    const row = screen.getAllByRole('option').find((option) => option.textContent.includes('Mira'));
    await fireEvent.click(row);
    await tick();
    expect(field.value).toBe('Ask @Mira ');
  });

  test('Escape closes the list alone and it stays shut for that token', async () => {
    render(MentionTextarea, { label: 'Body', suggest: syncSuggest });
    const field = screen.getByRole('textbox');
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    await type(field, 'Ask @');
    await fireEvent.keyDown(field, { key: 'Escape' });
    document.removeEventListener('keydown', outer);
    await tick();
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
    await type(field, 'Ask @m');
    expect(screen.queryByRole('listbox')).toBeNull();
    await type(field, 'Ask @m and @');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  test('async suggestions show loading and ignore a stale answer', async () => {
    const pending = [];
    const suggest = (kind, query) =>
      new Promise((resolve) => {
        pending.push({ query, resolve });
      });
    render(MentionTextarea, { label: 'Body', suggest, loadingLabel: 'Looking' });
    const field = screen.getByRole('textbox');
    await type(field, '@t');
    expect(screen.getByRole('status').textContent).toBe('Looking');
    expect(screen.getByText('Looking', { selector: 'p[aria-hidden]' })).toBeTruthy();
    await type(field, '@th');
    pending[1].resolve([{ value: 'Theo', label: 'Theo' }]);
    await tick();
    await tick();
    expect(screen.getAllByRole('option').map((option) => option.textContent.replace(/\s+/g, ''))).toEqual(['@Theo']);
    pending[0].resolve([{ value: 'Tess', label: 'Tess' }]);
    await tick();
    await tick();
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe('1 suggestion');
  });
});
