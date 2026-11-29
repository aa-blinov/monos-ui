import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import ErrorSummary from '../src/components/ErrorSummary.svelte';
import {
  check,
  createForm,
  email,
  focusField,
  match,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required,
} from '../src/form.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeComponent } from '../scripts/build-types.js';
import TextField from '../src/components/TextField.svelte';
import MaskedField from '../src/components/MaskedField.svelte';
import ValidationHarness from './fixtures/ValidationHarness.svelte';

// A failed submit focuses its field on the next frame; let that frame pass
// before the next test puts fields with the same ids on the page.
afterEach(async () => {
  cleanup();
  await new Promise((resolve) => requestAnimationFrame(resolve));
});

async function settle() {
  for (let i = 0; i < 4; i += 1) await tick();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await tick();
}

describe('rules', () => {
  test('required refuses blanks, empty lists and an unticked box, not a zero', () => {
    const rule = required('Needed');
    expect(['', '   ', null, undefined, [], false].map((value) => rule(value))).toEqual(Array(6).fill('Needed'));
    expect([0, 'a', ['x'], true].map((value) => rule(value))).toEqual(['', '', '', '']);
  });

  test('lengths and limits say their number, and skip an empty value', () => {
    expect(minLength(3)('ab')).toBe('Use at least 3 characters.');
    expect(minLength(3)('')).toBe('');
    expect(maxLength(2, (n) => `Max ${n}`)('abc')).toBe('Max 2');
    expect(min(1)(0)).toBe('Enter 1 or more.');
    expect(max(10)('11')).toBe('Enter 10 or less.');
    expect(max(10)(10)).toBe('');
  });

  test('a global pattern gives the same answer every time', () => {
    const rule = pattern(/^\d+$/g, 'Digits');
    expect(rule('12')).toBe('');
    expect(rule('12')).toBe('');
    expect(rule('1a')).toBe('Digits');
  });

  test('email catches a typo; match compares with another field', () => {
    expect(email()('ada@example')).toMatch(/email address/);
    expect(email()('ada@example.com')).toBe('');
    expect(match('password')('b', { password: 'a' })).toBe('The two entries do not match.');
    expect(match('password')('a', { password: 'a' })).toBe('');
  });

  test('check returns the first failing message, and takes custom rules', () => {
    const custom = (value) => (value === 'admin' ? 'Taken' : '');
    expect(check([required('Needed'), custom], 'admin', {})).toBe('Taken');
    expect(check([required('Needed'), custom], '', {})).toBe('Needed');
    expect(check(undefined, '', {})).toBe('');
  });
});

describe('createForm', () => {
  const make = (options = {}) =>
    createForm({
      initial: { email: '', password: '', confirm: '' },
      rules: { email: [required('Enter your email.'), email()], confirm: match('password') },
      ...options,
    });

  test('a field is checked on blur by default, not while typing', () => {
    const form = make();
    form.setValue('email', 'ada');
    expect(get(form.errors).email).toBeUndefined();
    form.blur('email');
    expect(get(form.errors).email).toMatch(/email address/);
    expect(get(form.touched).email).toBe(true);
  });

  test('a fixed mistake clears as it is typed, whatever validateOn says', () => {
    const form = make({ validateOn: 'submit' });
    form.validate();
    expect(get(form.errors).email).toBe('Enter your email.');
    form.setValue('email', 'ada@example.com');
    expect(get(form.errors).email).toBeUndefined();
  });

  test('validateOn input checks a touched field as it changes', () => {
    const form = make({ validateOn: 'input' });
    form.touch('email');
    form.setValue('email', 'ada');
    expect(get(form.errors).email).toMatch(/email address/);
  });

  test('a repeated password follows the original once it shows an error', () => {
    const form = make();
    form.setValue('password', 'one');
    form.setValue('confirm', 'two');
    form.blur('confirm');
    expect(get(form.errors).confirm).toBeTruthy();
    form.setValue('password', 'two');
    expect(get(form.errors).confirm).toBeUndefined();
  });

  test('a valid submit calls the handler with the values; an invalid one does not', async () => {
    const save = vi.fn();
    const form = make();
    await form.handleSubmit(save)({ preventDefault() {} });
    expect(save).not.toHaveBeenCalled();
    expect(get(form.submitted)).toBe(true);
    expect(get(form.attempts)).toBe(1);
    form.setValue('email', 'ada@example.com');
    await form.handleSubmit(save)();
    expect(save).toHaveBeenCalledWith({ email: 'ada@example.com', password: '', confirm: '' }, form);
  });

  test('an async submit holds submitting, ignores a second submit, and shows server errors', async () => {
    let finish;
    const save = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    const submit = form.handleSubmit(save);
    const first = submit();
    await tick();
    expect(get(form.submitting)).toBe(true);
    await submit();
    expect(save).toHaveBeenCalledTimes(1);
    finish({ errors: { email: 'That email already has an account.' } });
    await first;
    expect(get(form.submitting)).toBe(false);
    expect(get(form.errors).email).toBe('That email already has an account.');
    expect(get(form.attempts)).toBe(1);
    // Editing the field clears the server's word with the client's rules.
    form.setValue('email', 'grace@example.com');
    expect(get(form.errors).email).toBeUndefined();
  });

  test('editing another field leaves a server error alone; editing its own field clears it', async () => {
    const form = make({ initial: { email: 'taken@example.com', password: '', confirm: '' } });
    form.setErrors({ email: 'That email already has an account.' });
    form.setValue('password', 'something');
    expect(get(form.errors).email).toBe('That email already has an account.');
    form.setValue('email', 'free@example.com');
    expect(get(form.errors).email).toBeUndefined();
  });

  test('a server error on a field without rules clears when that field changes', () => {
    const form = createForm({ initial: { coupon: 'OLD' } });
    form.setErrors({ coupon: 'That code has expired.' });
    form.setValue('coupon', 'NEW');
    expect(get(form.errors).coupon).toBeUndefined();
  });

  test('each submit clears the server’s errors and asks again, so none locks the form', async () => {
    const save = vi.fn().mockResolvedValueOnce({ errors: { _form: 'Try again later.', email: 'Busy' } });
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    await form.handleSubmit(save)();
    expect(get(form.errors)).toEqual({ _form: 'Try again later.', email: 'Busy' });
    // Nothing edited: a form-wide error and a transient one must not block the retry.
    await form.handleSubmit(save)();
    expect(save).toHaveBeenCalledTimes(2);
    expect(get(form.errors)).toEqual({});
  });

  test('a submit that fails the client’s rules keeps the server’s errors', async () => {
    const save = vi.fn();
    const form = createForm({
      initial: { email: 'taken@example.com', password: 'short' },
      rules: { password: minLength(10) },
    });
    form.setErrors({ email: 'That email is taken.', _form: 'Try again later.' });
    await form.handleSubmit(save)();
    expect(save).not.toHaveBeenCalled();
    expect(get(form.errors)).toEqual({
      email: 'That email is taken.',
      _form: 'Try again later.',
      password: 'Use at least 10 characters.',
    });
  });

  test('a cycle in the values neither throws nor hides a change', () => {
    const node = { label: '' };
    node.self = node;
    const form = createForm({ initial: { node }, rules: { node: (value) => (value.label ? '' : 'Name it.') } });
    form.validate();
    const current = get(form.values);
    current.node.label = 'Root';
    form.values.set(current);
    expect(get(form.errors).node).toBeUndefined();
  });

  test('a change deep inside a value is seen, so its error clears', () => {
    const form = createForm({
      initial: { address: { city: '' } },
      rules: { address: (value) => (value.city ? '' : 'Enter a city.') },
    });
    form.validate();
    expect(get(form.errors).address).toBe('Enter a city.');
    // What `bind:value={$values.address.city}` does: change in place, then set the same object.
    const current = get(form.values);
    current.address.city = 'Porto';
    form.values.set(current);
    expect(get(form.errors).address).toBeUndefined();
  });

  test('without a handler a valid form is left to the browser to post', async () => {
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    const valid = { preventDefault: vi.fn() };
    await form.handleSubmit()(valid);
    expect(valid.preventDefault).not.toHaveBeenCalled();
    const invalid = { preventDefault: vi.fn() };
    form.setValue('email', '');
    await form.handleSubmit()(invalid);
    expect(invalid.preventDefault).toHaveBeenCalled();
  });

  test('a reset while a submit is in flight drops that submit’s late answer', async () => {
    let finish;
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    const pending = form.handleSubmit(() => new Promise((resolve) => (finish = resolve)))();
    await tick();
    form.reset();
    finish({ errors: { email: 'Late' } });
    await pending;
    expect(get(form.errors)).toEqual({});
    expect(get(form.submitting)).toBe(false);
  });

  test('a thrown submit still ends submitting', async () => {
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    await expect(
      form.handleSubmit(() => {
        throw new Error('offline');
      })(),
    ).rejects.toThrow('offline');
    expect(get(form.submitting)).toBe(false);
  });

  test('without a document it validates and submits all the same', async () => {
    const save = vi.fn();
    const form = make({ initial: { email: 'ada@example.com', password: '', confirm: '' } });
    await form.handleSubmit(save)();
    expect(save).toHaveBeenCalled();
  });
});

describe('ErrorSummary', () => {
  test('renders nothing without errors, and links each error to its field', () => {
    const { component, container } = render(ErrorSummary, { errors: [] });
    expect(container.textContent.trim()).toBe('');
    component.$set({ errors: { name: 'Enter your name.' }, idFor: (name) => `field-${name}` });
    return tick().then(() => {
      const link = screen.getByRole('link', { name: 'Enter your name.' });
      expect(link.getAttribute('href')).toBe('#field-name');
      expect(screen.getByRole('heading', { name: 'There is a problem' })).toBeTruthy();
    });
  });

  test('a failed submit focuses the summary, listed in page order, not the field', async () => {
    render(ValidationHarness);
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    const box = screen.getByRole('heading', { name: 'There is a problem' }).parentElement;
    await vi.waitFor(() => expect(document.activeElement).toBe(box));
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Enter your name.',
      'Enter your email.',
      'Choose a plan.',
      'Choose a topic.',
    ]);
  });

  test('fixing one field does not take focus back to the summary', async () => {
    render(ValidationHarness);
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    const field = screen.getByLabelText('Name');
    field.focus();
    await fireEvent.input(field, { target: { value: 'Ada' } });
    await settle();
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole('link', { name: 'Enter your name.' })).toBeNull();
  });

  test('a link focuses its field, and a group gives focus to its first control', async () => {
    render(ValidationHarness);
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    await fireEvent.click(screen.getByRole('link', { name: 'Enter your email.' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Email'));
    await fireEvent.click(screen.getByRole('link', { name: 'Choose a plan.' }));
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Free' }));
  });

  test('without a summary, a failed submit focuses the first bad field on the page', async () => {
    render(ValidationHarness, { summary: false });
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
  });

  test('leaving a field checks it through the form action', async () => {
    render(ValidationHarness);
    const field = screen.getByLabelText('Email');
    await fireEvent.input(field, { target: { value: 'ada' } });
    await fireEvent.focusOut(field);
    await tick();
    expect(field.getAttribute('aria-invalid')).toBe('true');
  });

  test('a valid form submits through the action with its values', async () => {
    const save = vi.fn();
    render(ValidationHarness, { onSubmit: save });
    await fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    await fireEvent.input(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
    await fireEvent.click(screen.getByRole('radio', { name: 'Pro' }));
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Tips' }));
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0]).toEqual({ name: 'Ada', email: 'ada@example.com', plan: 'pro', topics: ['tips'] });
  });

  test('focusOnMount takes focus when the page arrives with errors', async () => {
    render(ErrorSummary, { errors: [{ id: 'x', message: 'Fix this' }], focusOnMount: true });
    await settle();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'There is a problem' }).parentElement);
  });

  test('each message keeps its own direction on a right-to-left page', async () => {
    render(ErrorSummary, { errors: [{ id: 'x', message: 'Enter your name.' }] });
    await tick();
    expect(screen.getByRole('link', { name: 'Enter your name.' }).getAttribute('dir')).toBe('auto');
  });

  test('a summary shown only with errors takes focus on the first failed submit', async () => {
    render(ValidationHarness, { conditional: true });
    expect(screen.queryByRole('region')).toBeNull();
    await fireEvent.submit(screen.getByRole('button', { name: 'Create account' }).closest('form'));
    await settle();
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('region', { name: 'There is a problem' })),
    );
    // A later fix does not pull focus back to it.
    const field = screen.getByLabelText('Name');
    field.focus();
    await fireEvent.input(field, { target: { value: 'Ada' } });
    await settle();
    expect(document.activeElement).toBe(field);
  });

  test('a summary that mounts on a blur error does not take focus', async () => {
    render(ValidationHarness, { conditional: true });
    const field = screen.getByLabelText('Email');
    field.focus();
    await fireEvent.input(field, { target: { value: 'ada' } });
    const name = screen.getByLabelText('Name');
    name.focus();
    await fireEvent.focusOut(field, { relatedTarget: name });
    await settle();
    expect(screen.getByRole('region', { name: 'There is a problem' })).toBeTruthy();
    expect(document.activeElement).toBe(name);
  });

  test('moving between the checkboxes of one group is not leaving it', async () => {
    const { component } = render(ValidationHarness, { summary: false });
    const news = screen.getByRole('checkbox', { name: 'News' });
    const tips = screen.getByRole('checkbox', { name: 'Tips' });
    news.focus();
    await fireEvent.focusOut(news, { relatedTarget: tips });
    await tick();
    expect(component.form && get(component.form.errors).topics).toBeUndefined();
    // Leaving the group for another field is leaving it.
    const name = screen.getByLabelText('Name');
    await fireEvent.focusOut(tips, { relatedTarget: name });
    await tick();
    expect(get(component.form.errors).topics).toBe('Choose a topic.');
  });

  test('a save that throws through the action is caught, reported and ends submitting', async () => {
    const failure = new Error('offline');
    const { component } = render(ValidationHarness, {
      onSubmit: () => {
        throw failure;
      },
    });
    const form = component.form;
    form.values.set({ name: 'Ada', email: 'ada@example.com', plan: 'pro', topics: ['news'] });
    const reported = vi.fn((event) => event.preventDefault());
    const element = document.querySelector('form');
    element.addEventListener('formerror', reported);
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    await fireEvent.submit(element);
    await settle();
    process.off('unhandledRejection', unhandled);
    expect(reported).toHaveBeenCalledTimes(1);
    expect(reported.mock.calls[0][0].detail.error).toBe(failure);
    expect(unhandled).not.toHaveBeenCalled();
    expect(get(form.submitting)).toBe(false);
  });

  test('focusField reports a missing field', () => {
    expect(focusField('nowhere')).toBe(false);
  });
});

describe('declarations', () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'monos-types-'));
  const describeSource = (name, source) => {
    const file = path.join(scratch, `${name}.svelte`);
    fs.writeFileSync(file, source);
    return describeComponent(file);
  };

  test('a stated type keeps the words beside it, and the header never types a prop', () => {
    const info = describeSource(
      'Typed',
      `<script>
  /**
   * A header that mentions @type {string} in passing.
   */
  export let first = null;
  /** Shown above the field. @type {{ id: string }[]} */
  export let items = [];
</script>
`,
    );
    const first = info.props.find((prop) => prop.name === 'first');
    const items = info.props.find((prop) => prop.name === 'items');
    expect(first.type).not.toBe('string');
    expect(items.type).toBe('{ id: string }[]');
    expect(items.doc).toBe('/** Shown above the field. */');
  });
});

describe('field descriptions', () => {
  // The error replaces the hint on screen; a reference to the hint pointed at nothing.
  test.each([
    ['TextField', TextField],
    ['MaskedField', MaskedField],
  ])('%s points aria-describedby only at lines on the page', async (_, Component) => {
    render(Component, { label: 'Phone', hint: 'Ten digits.', error: 'Enter all ten digits.', mask: '999' });
    await tick();
    const ids = screen.getByLabelText('Phone').getAttribute('aria-describedby').split(' ');
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(document.getElementById(id)).toBeTruthy();
  });
});
