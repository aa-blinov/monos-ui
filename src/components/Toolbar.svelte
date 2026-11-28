<script>
  /**
   * A row of controls with one tab stop, the WAI-ARIA toolbar. Tab enters and
   * leaves the bar; Left/Right (Up/Down when vertical) move between the
   * buttons inside it, Home/End jump. Anything focusable in the slot takes part,
   * including the buttons of a ToggleGroup, a Menu trigger or a Toggle; a text
   * field keeps its arrow keys.
   *
   * Use `ToolbarSeparator`-style dividers by putting `<span role="separator">`
   * or a `Separator` in the slot.
   */
  import { onDestroy, onMount } from 'svelte';
  import { logicalKey } from '../floating.js';

  export let label = '';
  export let orientation = 'horizontal';
  export let variant = 'bar';

  let className = '';
  export { className as class };

  let root;
  let current = null;
  let observer;

  const SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]';

  // A control that cannot take focus is not a stop: a natively disabled button
  // (which keeps the tabindex a group gave it) or one hidden at this width. An
  // aria-disabled control stays in the sequence so a screen reader can find it.
  function shown(element) {
    for (let node = element; node && node !== root; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }

  function items() {
    if (!root) return [];
    return [...root.querySelectorAll(SELECTOR)].filter(
      (element) =>
        !element.disabled &&
        !element.closest('[role="menu"], [role="dialog"], [role="listbox"], [hidden], [inert]') &&
        shown(element),
    );
  }

  // Only one control may sit in the tab order; nested groups that run their own
  // roving tabindex are flattened into this one.
  function sync() {
    const all = items();
    if (!all.length) return;
    // The first control is the way in, as the toolbar pattern asks; a nested
    // group's own tab stop does not get to choose it.
    if (!current || !all.includes(current)) current = all[0];
    for (const element of root.querySelectorAll(SELECTOR)) {
      if (!all.includes(element) && element.getAttribute('tabindex') === '0') element.setAttribute('tabindex', '-1');
    }
    // Writing an unchanged attribute still notifies the observer, so only real changes are written.
    for (const element of all) {
      const next = element === current ? '0' : '-1';
      if (element.getAttribute('tabindex') !== next) element.setAttribute('tabindex', next);
    }
  }

  function isTextField(element) {
    return (
      element.tagName === 'TEXTAREA' ||
      (element.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(element.type))
    );
  }

  function onKeydown(event) {
    const all = items();
    const index = all.indexOf(document.activeElement);
    if (index < 0) return;
    const vertical = orientation === 'vertical';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    if (
      isTextField(all[index]) &&
      (logicalKey(event) === next || logicalKey(event) === previous || event.key === 'Home' || event.key === 'End')
    )
      return;
    let target = null;
    if (logicalKey(event) === next) target = all[(index + 1) % all.length];
    else if (logicalKey(event) === previous) target = all[(index - 1 + all.length) % all.length];
    else if (event.key === 'Home') target = all[0];
    else if (event.key === 'End') target = all[all.length - 1];
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    current = target;
    sync();
    target.focus();
  }

  function onFocusin(event) {
    if (items().includes(event.target)) {
      current = event.target;
      sync();
    }
  }

  onMount(() => {
    sync();
    if (typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(() => queueMicrotask(sync));
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['tabindex', 'disabled', 'hidden', 'class', 'style', 'aria-disabled'],
    });
    // A breakpoint can hide the current stop without touching the DOM.
    window.addEventListener('resize', sync);
  });

  onDestroy(() => {
    observer?.disconnect();
    if (typeof window !== 'undefined') window.removeEventListener('resize', sync);
  });
</script>

<!-- Focus lives on the controls inside; the bar itself is never a tab stop. -->
<!-- svelte-ignore a11y-interactive-supports-focus -->
<div
  bind:this={root}
  role="toolbar"
  aria-label={label || undefined}
  aria-orientation={orientation}
  class="flex gap-1 {orientation === 'vertical' ? 'flex-col items-stretch' : 'flex-wrap items-center'} {variant ===
  'bar'
    ? 'rounded-ui border border-line bg-canvas p-1'
    : ''} {className}"
  on:keydown|capture={onKeydown}
  on:focusin={onFocusin}
>
  <slot />
</div>
