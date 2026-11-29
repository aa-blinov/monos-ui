/**
 * Form validation without a dependency: rules, stores for values, errors and
 * touched fields, and a submit handler that stops a bad submit, focuses the
 * problem and maps a server's errors back to the fields. Public.
 *
 * The kit's fields already show `error` under themselves; this module only
 * decides what the errors are. The form stays a real <form> with named fields,
 * so it still posts when scripts are off.
 */
import { get, writable } from 'svelte/store';

const empty = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0) ||
  value === false;

// A deep copy of plain objects, lists and dates. Anything else (a File, a Map,
// a Set, a class instance, an object without a prototype) is kept by reference,
// which is how it is compared too. A cycle is kept by reference where it closes.
const plain = (value) =>
  value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

function snapshot(value, seen = new WeakMap()) {
  if (value instanceof Date) return new Date(value.getTime());
  if (!Array.isArray(value) && !plain(value)) return value;
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const [key, inner] of Object.entries(value)) copy[key] = snapshot(inner, seen);
  return copy;
}

function same(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  const lists = Array.isArray(a) && Array.isArray(b);
  if (!lists && !(plain(a) && plain(b))) return false;
  // A pair already being compared further up a cycle is taken as equal here.
  const pairs = seen.get(a);
  if (pairs?.has(b)) return true;
  if (pairs) pairs.add(b);
  else seen.set(a, new Set([b]));
  if (lists) return a.length === b.length && a.every((item, index) => same(item, b[index], seen));
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => same(a[key], b[key], seen));
}

const say = (message, ...args) => (typeof message === 'function' ? message(...args) : message);

/** The value is there: not blank, not an empty list, not an unticked box. */
export function required(message = 'This field is required.') {
  return (value) => (empty(value) ? say(message) : '');
}

export function minLength(length, message = (n) => `Use at least ${n} characters.`) {
  return (value) => (!empty(value) && String(value).length < length ? say(message, length) : '');
}

export function maxLength(length, message = (n) => `Use ${n} characters or fewer.`) {
  return (value) => (!empty(value) && String(value).length > length ? say(message, length) : '');
}

export function min(limit, message = (n) => `Enter ${n} or more.`) {
  return (value) => (!empty(value) && Number(value) < limit ? say(message, limit) : '');
}

export function max(limit, message = (n) => `Enter ${n} or less.`) {
  return (value) => (!empty(value) && Number(value) > limit ? say(message, limit) : '');
}

export function pattern(expression, message = 'Enter a value in the right format.') {
  return (value) => {
    if (empty(value)) return '';
    // A global or sticky expression keeps its place between tests; start fresh each time.
    expression.lastIndex = 0;
    return expression.test(String(value)) ? '' : say(message);
  };
}

/** Something@something.something: enough to catch a typo, not a mailbox check. */
export function email(message = 'Enter an email address, like name@example.com.') {
  return pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message);
}

/** The same value as another field, such as a repeated password. */
export function match(other, message = 'The two entries do not match.') {
  return (value, values) => (!empty(value) && value !== values?.[other] ? say(message, other) : '');
}

/** The first message a field's rules give, or ''. */
export function check(rules, value, values) {
  const list = Array.isArray(rules) ? rules : rules ? [rules] : [];
  for (const rule of list) {
    const message = typeof rule === 'function' ? rule(value, values) : '';
    if (message) return String(message);
  }
  return '';
}

/**
 * Moves to a field by id: scrolled to the middle of the window, then focused.
 * A group (a fieldset, a radio group) gives focus to its first control.
 */
export function focusField(id) {
  if (typeof document === 'undefined' || !id) return false;
  const target = document.getElementById(id);
  if (!target) return false;
  const control =
    target.matches('input, select, textarea, button, [tabindex]') && !target.matches('fieldset')
      ? target
      : target.querySelector('input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])');
  const element = control || target;
  target.scrollIntoView?.({ block: 'center' });
  element.focus?.({ preventScroll: true });
  return document.activeElement === element;
}

/**
 * `createForm({ initial, rules, validateOn, idFor })`
 *
 * validateOn: blur | input | submit
 *
 * A field with an error is checked again on every change, whatever
 * `validateOn` says, so a fixed mistake clears at once; a field without one
 * waits for its blur, its input or the submit.
 */
export function createForm({ initial = {}, rules = {}, validateOn = 'blur', idFor = (name) => name } = {}) {
  const start = { ...initial };
  const values = writable({ ...start });
  const errors = writable({});
  const touched = writable({});
  const submitting = writable(false);
  const submitted = writable(false);
  // Each submit that ends in errors adds one, so an ErrorSummary knows to take focus.
  const attempts = writable(0);

  // The last failed attempt no ErrorSummary has taken focus for. A summary may
  // mount after the attempt is counted (one shown only while there are errors),
  // so it claims the attempt when it finds it unclaimed; the first bad field
  // gets focus only when no summary claims it before the next frame.
  let unclaimed = null;
  // Fields whose error came from elsewhere (a server). Only an edit to that
  // field clears it: the client's rules passing says nothing about a taken name.
  const external = new Set();
  // A reset while a submit is in flight makes that submit's late answer stale.
  let generation = 0;

  const names = () => [...new Set([...Object.keys(rules), ...Object.keys(get(values))])];

  function errorFor(name, current = get(values)) {
    return check(rules[name], current[name], current);
  }

  function setFieldError(name, message) {
    errors.update((all) => {
      if ((all[name] || '') === message) return all;
      const next = { ...all };
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });
  }

  /** Checks every field with rules, or the ones named; true when none has an error. */
  function validate(only) {
    const current = get(values);
    const list = only ? [].concat(only) : Object.keys(rules);
    for (const name of list) setFieldError(name, errorFor(name, current));
    return list.every((name) => !get(errors)[name]);
  }

  // Re-check after each change: fields that show an error (so a fix clears it,
  // and a repeated password follows its original), and every touched field when
  // validating on input.
  // A deep snapshot, not the object: `bind:value={$values.name}` (or
  // `$values.address.city`) changes the store's object in place and sets it
  // again, so the same reference holds new values at any depth.
  let previous = snapshot(get(values));
  values.subscribe((current) => {
    const changed = Object.keys({ ...previous, ...current }).filter((name) => !same(previous[name], current[name]));
    previous = snapshot(current);
    if (!changed.length) return;
    const shown = get(errors);
    const seen = get(touched);
    for (const name of changed) {
      if (!external.has(name)) continue;
      external.delete(name);
      if (!rules[name]) setFieldError(name, '');
    }
    for (const name of Object.keys(rules)) {
      if (external.has(name)) continue;
      if (shown[name] || (validateOn === 'input' && seen[name])) {
        setFieldError(name, errorFor(name, current));
      }
    }
  });

  function setValue(name, value) {
    values.update((all) => ({ ...all, [name]: value }));
  }

  function touch(name) {
    touched.update((all) => (all[name] ? all : { ...all, [name]: true }));
  }

  /** What a field's blur does: marks it touched and, unless only on submit, checks it. */
  function blur(name) {
    touch(name);
    if (validateOn !== 'submit' && rules[name]) setFieldError(name, errorFor(name));
  }

  /** Errors from elsewhere, a server's above all: `{ [name]: message }`, shown and announced. */
  function setErrors(map = {}) {
    const entries = Object.entries(map).filter(([, message]) => message);
    if (!entries.length) return;
    for (const [name] of entries) external.add(name);
    errors.update((all) => ({
      ...all,
      ...Object.fromEntries(entries.map(([name, message]) => [name, String(message)])),
    }));
    touched.update((all) => ({ ...all, ...Object.fromEntries(entries.map(([name]) => [name, true])) }));
    announceErrors();
  }

  function firstInvalid() {
    const shown = get(errors);
    const ids = names()
      .filter((name) => shown[name])
      .map((name) => idFor(name));
    if (typeof document === 'undefined') return ids[0];
    // The page's order, not the rules' order: a person reads top to bottom.
    const placed = ids
      .map((id) => [id, document.getElementById(id)])
      .filter(([, element]) => element)
      .sort(([, a], [, b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    return placed[0]?.[0] ?? ids[0];
  }

  function announceErrors() {
    attempts.update((count) => count + 1);
    const attempt = get(attempts);
    unclaimed = attempt;
    if (typeof window === 'undefined') return;
    // The fields redraw with their errors first, and a summary may mount and
    // claim the attempt; the first bad field is read when the frame comes.
    const mine = generation;
    const go = () => {
      if (mine !== generation || unclaimed !== attempt) return;
      unclaimed = null;
      const id = firstInvalid();
      if (id) focusField(id);
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(go);
    else go();
  }

  /** For ErrorSummary: takes the focus of a failed attempt no one has handled yet. */
  function claim(attempt) {
    if (attempt == null || attempt !== unclaimed) return false;
    unclaimed = null;
    return true;
  }

  /**
   * A submit handler: `on:submit={form.handleSubmit(save)}`. It checks every
   * field and stops the browser's submit when one fails or when `save` takes
   * over; `save(values, form)` runs only when all pass. Without `save` a valid
   * form posts to its action as usual. `save` may be async; a returned
   * `{ errors }` (or a call to `form.setErrors`) shows a server's answer, which
   * holds until its field is edited or the next submit asks again. A second
   * submit while one is in flight is ignored; a `save` that throws rejects.
   */
  function handleSubmit(onSubmit) {
    return async (event) => {
      if (get(submitting)) {
        event?.preventDefault?.();
        return;
      }
      submitted.set(true);
      touched.update((all) => ({ ...all, ...Object.fromEntries(Object.keys(rules).map((name) => [name, true])) }));
      // The client's rules first. A field they fail shows their message; a
      // server's errors elsewhere stay, so a short password does not cost the
      // person the server's word about their email and another round trip.
      const current = get(values);
      let failed = false;
      for (const name of Object.keys(rules)) {
        const message = errorFor(name, current);
        if (message) {
          failed = true;
          external.delete(name);
          setFieldError(name, message);
        } else if (!external.has(name)) {
          setFieldError(name, '');
        }
      }
      if (failed) {
        event?.preventDefault?.();
        announceErrors();
        return;
      }
      // A server's errors belong to its last answer: once the client's rules
      // pass they are cleared and the server answers again, so one the person
      // cannot fix by editing (a form-wide `_form`, a "try again later") never
      // locks the form.
      for (const name of external) setFieldError(name, '');
      external.clear();
      // Without a handler the browser's own submit goes ahead: the form posts to
      // its action, as a SvelteKit form action without a script of its own expects.
      if (!onSubmit) return;
      event?.preventDefault?.();
      const mine = generation;
      submitting.set(true);
      try {
        const result = await onSubmit(get(values), api);
        if (mine !== generation) return;
        if (result && typeof result === 'object' && result.errors) setErrors(result.errors);
      } finally {
        if (mine === generation) submitting.set(false);
      }
    };
  }

  /** Back to the first values, with no errors and nothing touched. */
  function reset(next) {
    generation += 1;
    const base = next ? { ...next } : { ...start };
    values.set(base);
    previous = snapshot(get(values));
    errors.set({});
    external.clear();
    unclaimed = null;
    touched.set({});
    submitting.set(false);
    submitted.set(false);
  }

  /**
   * An action for the <form>: `use:form.enhance={save}`. A field's blur is
   * read from the focus leaving a control whose `name` or `id` is a field, and
   * the submit goes through `handleSubmit(save)`.
   */
  function enhance(node, onSubmit) {
    let submit = handleSubmit(onSubmit);
    const byId = () => Object.fromEntries(names().map((name) => [idFor(name), name]));
    const onFocusOut = (event) => {
      const target = event.target;
      if (!target) return;
      // Leaving one radio for the next in the same group is not leaving the field.
      const name = (target.name && names().includes(target.name) && target.name) || byId()[target.id];
      if (!name) return;
      // Moving between the radios or checkboxes of one group, or within the
      // field's own container, is not leaving the field.
      const next = event.relatedTarget;
      if (next && target.name && next.name === target.name) return;
      const container = typeof document !== 'undefined' ? document.getElementById(idFor(name)) : null;
      if (next && container && container !== target && container.contains(target) && container.contains(next)) return;
      blur(name);
    };
    // A save that throws would be an unhandled rejection from an event listener.
    // It is offered to the page as a `formerror` event on the form; when nothing
    // cancels that event, it goes to the console. `submitting` is already reset.
    const onSubmitEvent = (event) =>
      submit(event).catch((error) => {
        const unhandled = node.dispatchEvent(
          new CustomEvent('formerror', { detail: { error }, bubbles: true, cancelable: true }),
        );
        if (unhandled) console.error(error);
      });
    node.addEventListener('focusout', onFocusOut);
    node.addEventListener('submit', onSubmitEvent);
    node.setAttribute('novalidate', '');
    return {
      update(next) {
        submit = handleSubmit(next);
      },
      destroy() {
        node.removeEventListener('focusout', onFocusOut);
        node.removeEventListener('submit', onSubmitEvent);
      },
    };
  }

  const api = {
    values,
    errors,
    touched,
    submitting,
    submitted,
    attempts,
    idFor,
    validate,
    setValue,
    setErrors,
    blur,
    touch,
    reset,
    handleSubmit,
    enhance,
    claim,
  };
  return api;
}
