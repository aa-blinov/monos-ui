<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * The filter button in a Table header and the small panel it opens. The
   * panel is moved to the body and placed beside the button: the table scrolls
   * sideways inside its own box, which would clip a panel drawn in place.
   * It closes on Escape (focus returns to the button), an outside press, or
   * focus that leaves it; it holds one text field or one native select.
   */
  import { createEventDispatcher, onDestroy, tick } from 'svelte';
  import { containsThroughPortals, isRtl, placeNextTo, portal } from '../../floating.js';
  import { animateElement } from '../../motion.js';
  import { closeOverlay, isTopOverlay, openOverlay } from '../../overlay-stack.js';
  import SelectField from '../SelectField.svelte';
  import TextField from '../TextField.svelte';

  export let column;
  export let value = '';
  export let buttonLabel = '';
  export let fieldLabel = '';
  export let anyLabel = 'Any';
  export let clearLabel = 'Clear';

  const dispatch = createEventDispatcher();
  const panelId = `ui-table-filter-${++counter}`;
  const token = {};

  let open = false;
  let button;
  let panel;
  let position = { left: -9999, top: -9999 };

  $: active = value !== '' && value !== null && value !== undefined;
  $: options = [
    { value: '', label: anyLabel },
    ...(column.filterOptions || []).map((option) =>
      typeof option === 'object'
        ? { value: String(option.value), label: option.label ?? String(option.value) }
        : { value: String(option), label: String(option) },
    ),
  ];

  async function show() {
    open = true;
    openOverlay(token);
    await tick();
    place();
    if (panel) animateElement(panel, { side: 'bottom' });
    panel?.querySelector('input, select')?.focus();
  }

  function place() {
    if (!button || !panel) return;
    const spot = placeNextTo(button.getBoundingClientRect(), panel.offsetWidth, panel.offsetHeight, {
      side: 'bottom',
      align: 'start',
      gap: 6,
      rtl: isRtl(button),
    });
    position = { left: spot.left, top: spot.top };
  }

  function hide(returnFocus = false) {
    if (!open) return;
    open = false;
    closeOverlay(token);
    position = { left: -9999, top: -9999 };
    if (returnFocus) button?.focus();
  }

  function change(next) {
    dispatch('change', next);
  }

  function onWindowPointerDown(event) {
    if (!open) return;
    if (button?.contains(event.target) || containsThroughPortals(panel, event.target)) return;
    hide(false);
  }

  function onWindowKeydown(event) {
    if (!open || event.defaultPrevented || event.key !== 'Escape' || !isTopOverlay(token)) return;
    event.preventDefault();
    hide(true);
  }

  function onPanelKeydown(event) {
    // Enter in the field is done: the filter already applied while typing.
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault();
      hide(true);
    }
  }

  function onFocusOut(event) {
    if (!open || !event.relatedTarget) return;
    if (event.relatedTarget === button || containsThroughPortals(panel, event.relatedTarget)) return;
    hide(false);
  }

  onDestroy(() => closeOverlay(token));
</script>

<svelte:window on:pointerdown={onWindowPointerDown} on:keydown={onWindowKeydown} on:resize={() => open && place()} />

<button
  bind:this={button}
  type="button"
  aria-label={buttonLabel}
  aria-haspopup="dialog"
  aria-expanded={open ? 'true' : 'false'}
  aria-controls={open ? panelId : undefined}
  class="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-ui align-middle normal-case transition-colors duration-fast max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11 {active
    ? 'text-accent-text'
    : 'text-ink-faint hover:text-ink'}"
  on:click={() => (open ? hide(true) : show())}
>
  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} aria-hidden="true">
    <path d="M4 5h16l-6 7.5V19l-4-2v-4.5L4 5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
  </svg>
</button>

<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div
  use:portal
  bind:this={panel}
  id={panelId}
  role="dialog"
  tabindex="-1"
  aria-label={fieldLabel}
  hidden={!open}
  class="fixed z-menu w-64 max-w-[calc(100vw-1rem)] rounded-ui border border-line bg-canvas p-3 text-start normal-case tracking-normal text-ink shadow-overlay"
  style="left: {position.left}px; top: {position.top}px"
  on:keydown={onPanelKeydown}
  on:focusout={onFocusOut}
>
  {#if open}
    {#if column.filter === 'select'}
      <SelectField
        label={fieldLabel}
        size="sm"
        value={active ? String(value) : ''}
        {options}
        on:change={(event) => change(event.target.value)}
      />
    {:else}
      <TextField
        label={fieldLabel}
        size="sm"
        type="search"
        value={active ? String(value) : ''}
        autocomplete="off"
        on:input={(event) => change(event.detail.target.value)}
      />
    {/if}
    {#if active}
      <button
        type="button"
        class="mt-2 text-xs text-ink-soft underline-offset-2 transition-colors duration-fast hover:text-ink hover:underline max-sm:min-h-11 touch:min-h-11"
        on:click={() => {
          change('');
          hide(true);
        }}>{clearLabel}</button
      >
    {/if}
  {/if}
</div>
