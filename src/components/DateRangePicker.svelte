<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A field for a span of days: a report period, a trip, a sprint. `value` is
   * `{ start, end }` in ISO `YYYY-MM-DD`. The panel shows two months on a wide
   * screen and one on a phone, and an optional list of `presets`
   * (`{ label, start, end }`) the host writes in its own words.
   *
   * The first click is the start, the second the end; the panel closes once
   * both are set. The calendar inside follows the WAI-ARIA date grid keys.
   */
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import Button from './Button.svelte';
  import Calendar from './Calendar.svelte';
  import Popover from './Popover.svelte';

  export let value = { start: '', end: '' };
  export let label = '';
  export let placeholder = 'Select dates';
  export let hint = '';
  export let error = '';
  export let min = '';
  export let max = '';
  export let locale = undefined;
  export let firstDay = 1;
  export let presets = [];
  export let marks = [];
  export let markLabel = 'marked';
  export let clearable = true;
  export let clearLabel = 'Clear';
  export let panelLabel = 'Dates';
  export let requiredLabel = 'required';
  export let previousLabel = 'Previous month';
  export let nextLabel = 'Next month';
  export let separator = '–';
  export let align = 'start';
  export let disabled = false;
  export let name = '';
  export let startName = '';
  export let endName = '';
  export let required = false;
  export let id = '';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-range-${++counter}`;
  $: fieldId = id || fallbackId;
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let open = false;
  let wasOpen = false;
  let committed = value;
  let triggerEl;
  let panelEl;
  let narrow = false;
  let query;
  let calendarMonth = '';

  const parse = (iso) => {
    const [year, month, day] = String(iso || '')
      .split('-')
      .map(Number);
    return year && month && day ? new Date(year, month - 1, day) : null;
  };

  $: startDate = parse(value?.start);
  $: endDate = parse(value?.end);
  $: display = (() => {
    if (!startDate) return '';
    const sameYear = endDate && startDate.getFullYear() === endDate.getFullYear();
    const first = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: sameYear ? undefined : 'numeric',
    }).format(startDate);
    if (!endDate) return `${first} ${separator} …`;
    const last = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(endDate);
    return `${first} ${separator} ${last}`;
  })();
  $: if (open) calendarMonth = '';

  // One month fits a phone; the second would only make the panel scroll.
  onMount(() => {
    if (typeof matchMedia === 'undefined') return;
    query = matchMedia('(max-width: 639px)');
    narrow = query.matches;
    query.addEventListener?.('change', onQuery);
  });
  onDestroy(() => query?.removeEventListener?.('change', onQuery));
  function onQuery(event) {
    narrow = event.matches;
  }

  // Closing through the binding skips Popover's own focus return, so the field
  // takes focus back itself; otherwise the chosen date unmounts under it.
  function finish() {
    open = false;
    void tick().then(() => triggerEl?.focus());
  }

  function onCalendar(event) {
    value = event.detail;
    if (value.start && value.end) {
      committed = value;
      dispatch('change', value);
      finish();
    }
  }

  // A panel closed with only a start leaves the value as it was, so the field,
  // the binding and the last change event never disagree.
  $: if (open && !wasOpen) {
    wasOpen = true;
    committed = value;
    // Focus starts on the grid's day, as in DatePicker, so the arrows work at once.
    void tick().then(() => panelEl?.querySelector('[data-date][tabindex="0"]')?.focus());
  } else if (!open && wasOpen) {
    wasOpen = false;
    if (value?.start && !value?.end) value = committed;
  }

  function applyPreset(preset) {
    value = { start: preset.start, end: preset.end };
    committed = value;
    calendarMonth = preset.start.slice(0, 7);
    dispatch('change', value);
    finish();
  }

  // Clear removes the footer it sits in, so focus moves to a day in the grid;
  // the empty range is what Escape keeps from now on.
  function clear() {
    value = { start: '', end: '' };
    committed = value;
    dispatch('change', value);
    void tick().then(() => panelEl?.querySelector('[data-date][tabindex="0"]')?.focus());
  }
</script>

<div class={className}>
  {#if label}
    <label id="{fieldId}-label" for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">
      {label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span><span class="sr-only"
          >, {requiredLabel}</span
        >{/if}
    </label>
  {/if}
  <Popover
    bind:open
    label={label || panelLabel}
    width={narrow ? 'lg' : presets.length ? 'xl' : 'auto'}
    {align}
    class="block w-full"
  >
    <svelte:fragment slot="trigger" let:toggle let:triggerProps>
      <!-- The name is the label and the chosen range together, so the value is heard, not only the field's title. -->
      <button
        bind:this={triggerEl}
        id={fieldId}
        aria-labelledby={label ? `${fieldId}-label ${fieldId}-value` : undefined}
        type="button"
        {...triggerProps}
        {disabled}
        aria-describedby={describedBy}
        class="flex h-9 w-full items-center justify-between gap-2 border-b bg-transparent px-1 text-start text-sm outline-none transition-colors duration-fast focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)] disabled:cursor-not-allowed disabled:opacity-50 max-sm:h-11 touch:h-11 {error
          ? 'border-danger'
          : 'border-line-control'} {display ? 'text-ink' : 'text-ink-faint'}"
        on:click={toggle}
      >
        <span id="{fieldId}-value" class="truncate tabular-nums">{display || placeholder}</span>
        <svg class="h-4 w-4 shrink-0 text-ink-muted" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="5" width="16" height="15" rx="1.5" stroke="currentColor" stroke-width="1.7" />
          <path d="M8 3v4M16 3v4M4 9h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </svg>
      </button>
    </svelte:fragment>

    <div class="flex gap-4 max-sm:flex-col" bind:this={panelEl}>
      {#if presets.length}
        <ul
          class="flex shrink-0 flex-col gap-0.5 border-e border-line pe-3 max-sm:flex-row max-sm:flex-wrap max-sm:border-b max-sm:border-e-0 max-sm:pb-3 max-sm:pe-0"
        >
          {#each presets as preset}
            {@const active = value?.start === preset.start && value?.end === preset.end}
            <li>
              <button
                type="button"
                aria-pressed={active}
                class="w-full whitespace-nowrap rounded-ui px-2.5 py-1.5 text-start text-xs transition-colors duration-fast max-sm:min-h-11 max-sm:border max-sm:border-line touch:min-h-11 {active
                  ? 'bg-surface-2 text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
                  : 'text-ink-soft hover:bg-surface hover:text-ink'}"
                on:click={() => applyPreset(preset)}>{preset.label}</button
              >
            </li>
          {/each}
        </ul>
      {/if}
      <div class="min-w-0 flex-1">
        {#key calendarMonth}
          <Calendar
            mode="range"
            {value}
            {min}
            {max}
            {locale}
            {firstDay}
            {marks}
            {markLabel}
            month={calendarMonth}
            {previousLabel}
            {nextLabel}
            months={narrow ? 1 : 2}
            label={label || panelLabel}
            class={narrow ? '' : 'min-w-[34rem]'}
            on:change={onCalendar}
          />
        {/key}
        {#if clearable && value?.start}
          <div class="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2">
            <span class="text-xs tabular-nums text-ink-faint">{display}</span>
            <Button variant="quiet" size="sm" on:click={clear}>{clearLabel}</Button>
          </div>
        {/if}
      </div>
    </div>
  </Popover>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text" role="alert"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
</div>

<!-- A hidden field carries the value into a native form and SvelteKit form actions,
     which never see the custom control itself. -->
{#if startName || name}<input
    type="hidden"
    name={startName || `${name}-start`}
    value={value?.start || ''}
    {disabled}
  />{/if}{#if endName || name}<input
    type="hidden"
    name={endName || `${name}-end`}
    value={value?.end || ''}
    {disabled}
  />{/if}
