<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A time of day. `value` is `HH:MM` on a 24-hour clock or ''; what the person
   * sees follows `locale` (or `hour12`). The field is a combobox: type freely
   * (`9`, `930`, `9:30 pm`, `21.30` all work) or pick from a list in `step`
   * minutes. The list opens on ArrowDown or a click and scrolls to the nearest
   * time; Enter takes the highlighted time, Escape closes, and leaving the
   * field reads whatever was typed.
   */
  import { pop } from '../motion.js';
  import { createEventDispatcher, tick } from 'svelte';

  export let value = '';
  export let label = '';
  export let placeholder = '';
  export let hint = '';
  export let error = '';
  export let step = 30;
  export let min = '00:00';
  export let max = '23:59';
  export let locale = undefined;
  export let hour12 = undefined;
  export let size = 'md';
  export let variant = 'underline';
  export let disabled = false;
  export let required = false;
  export let id = '';
  export let name = '';
  export let listLabel = 'Times';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-time-${++counter}`;
  $: fieldId = id || fallbackId;
  $: listId = `${fieldId}-list`;
  $: describedBy =
    [hint ? `${fieldId}-hint` : '', error ? `${fieldId}-error` : ''].filter(Boolean).join(' ') || undefined;

  let open = false;
  let draft = '';
  let editing = false;
  let highlighted = -1;
  // A typed time such as 9:47 wins over the list; an arrow press hands Enter back to the list.
  let typed = false;
  let wrapper;
  let listEl;

  const pad = (number) => String(number).padStart(2, '0');
  const toMinutes = (hhmm) => {
    const [hours, minutes] = String(hhmm || '')
      .split(':')
      .map(Number);
    return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : null;
  };
  const fromMinutes = (total) => `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;

  $: formatter = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12 });
  $: format = (hhmm) => {
    const total = toMinutes(hhmm);
    if (total === null) return '';
    return formatter.format(new Date(2024, 0, 1, Math.floor(total / 60), total % 60));
  };
  $: options = (() => {
    const out = [];
    const from = toMinutes(min) ?? 0;
    const to = toMinutes(max) ?? 1439;
    for (let total = from; total <= to; total += Math.max(1, step)) out.push(fromMinutes(total));
    return out;
  })();
  $: shown = editing ? draft : format(value);
  // While typed text leads, no option is announced as active: Enter commits the text.
  $: activeId = open && highlighted >= 0 && !typed ? `${fieldId}-option-${highlighted}` : undefined;
  $: heights = { sm: 'h-7 text-xs', md: 'h-9 text-sm', lg: 'h-11 text-sm' }[size] || 'h-9 text-sm';

  // Reads what a person types, in the shapes people actually type a time.
  // The locale's own words for morning and afternoon ("오후", "下午", "م") and its
  // digits are learnt from Intl, so the field reads back what it displays.
  $: dayPeriods = (() => {
    const period = (hour) =>
      new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true })
        .formatToParts(new Date(2024, 0, 1, hour))
        .find((part) => part.type === 'dayPeriod')
        ?.value.toLowerCase()
        .replace(/[.\s]/g, '');
    return { am: period(9) || 'am', pm: period(21) || 'pm' };
  })();
  $: digitMap = (() => {
    const map = new Map();
    const formatter = new Intl.NumberFormat(locale, { useGrouping: false });
    for (let digit = 0; digit <= 9; digit += 1) map.set(formatter.format(digit), String(digit));
    return map;
  })();

  function parse(text) {
    const raw = Array.from(
      String(text || '')
        .trim()
        .toLowerCase(),
    )
      .map((char) => digitMap.get(char) ?? char)
      .join('');
    if (!raw) return '';
    const compact = raw.replace(/[.\s]/g, '');
    // The locale's own words decide; the a/p letters are only a fallback when
    // neither word is there, because some morning words hold a "p" ("PG", "p.d.").
    const saysPm = compact.includes(dayPeriods.pm);
    const saysAm = compact.includes(dayPeriods.am);
    const pm = saysPm || (!saysAm && /p/.test(compact));
    const am = !pm && (saysAm || /a/.test(compact));
    const digits = raw.replace(/[^\d:.\s]/g, '').trim();
    let hours;
    let minutes = 0;
    const parts = digits.split(/[:.\s]+/).filter(Boolean);
    if (parts.length >= 2) {
      hours = Number(parts[0]);
      minutes = Number(parts[1]);
    } else if (parts.length === 1) {
      const only = parts[0];
      if (only.length <= 2) hours = Number(only);
      else {
        hours = Number(only.slice(0, only.length - 2));
        minutes = Number(only.slice(-2));
      }
    } else return null;
    if (pm && hours < 12) hours += 12;
    if (am && hours === 12) hours = 0;
    if (!(hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60)) return null;
    const total = hours * 60 + minutes;
    const low = toMinutes(min) ?? 0;
    const high = toMinutes(max) ?? 1439;
    return fromMinutes(Math.min(high, Math.max(low, total)));
  }

  function nearestIndex(hhmm) {
    const target = toMinutes(hhmm) ?? new Date().getHours() * 60 + new Date().getMinutes();
    let best = 0;
    options.forEach((option, index) => {
      if (Math.abs(toMinutes(option) - target) < Math.abs(toMinutes(options[best]) - target)) best = index;
    });
    return best;
  }

  async function show() {
    if (disabled || open) return;
    open = true;
    highlighted = nearestIndex(parse(draft) || value);
    await scrollToHighlighted('center');
  }

  async function scrollToHighlighted(block = 'nearest') {
    await tick();
    // getElementById, not a selector: a host id such as "2fa" is not a valid CSS selector.
    document.getElementById(`${fieldId}-option-${highlighted}`)?.scrollIntoView?.({ block });
  }

  function commit(next) {
    if (next === null) {
      draft = format(value);
      return;
    }
    if (next !== value) {
      value = next;
      dispatch('change', value);
    }
    draft = format(value);
  }

  function pick(option) {
    if (option === undefined) return;
    commit(option);
    open = false;
  }

  function onKeydown(event) {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        void show();
        return;
      }
      typed = false;
      highlighted = Math.min(options.length - 1, Math.max(0, highlighted + (event.key === 'ArrowDown' ? 1 : -1)));
      void scrollToHighlighted();
    } else if (event.key === 'Enter') {
      if (open && !typed && highlighted >= 0) {
        event.preventDefault();
        pick(options[highlighted]);
      } else {
        commit(parse(draft));
        open = false;
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      // The list closes alone; a Modal or Popover around the field stays open.
      event.stopPropagation();
      open = false;
    }
  }

  function onInput(event) {
    draft = event.currentTarget.value;
    typed = true;
    const parsed = parse(draft);
    if (parsed) {
      highlighted = nearestIndex(parsed);
      if (open) void scrollToHighlighted('center');
    }
  }

  function onFocus() {
    editing = true;
    typed = false;
    draft = format(value);
  }

  function onBlur(event) {
    if (wrapper?.contains(event.relatedTarget)) return;
    commit(parse(draft));
    editing = false;
    open = false;
  }

  function onWindowPointerDown(event) {
    if (open && wrapper && !wrapper.contains(event.target)) open = false;
  }
</script>

<svelte:window on:pointerdown={onWindowPointerDown} />

<div class={className}>
  {#if label}
    <label for={fieldId} class="mb-1.5 block text-xs uppercase tracking-widest text-ink-soft">
      {label}{#if required}<span class="text-danger-text" aria-hidden="true"> *</span>{/if}
    </label>
  {/if}
  <div class="relative" bind:this={wrapper}>
    <input
      id={fieldId}
      type="text"
      role="combobox"
      inputmode="text"
      autocomplete="off"
      spellcheck="false"
      aria-expanded={open ? 'true' : 'false'}
      aria-controls={open ? listId : undefined}
      aria-activedescendant={activeId}
      aria-autocomplete="list"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      placeholder={placeholder || format('09:30')}
      {disabled}
      {required}
      value={shown}
      class="w-full pe-8 tabular-nums text-ink outline-none transition-colors duration-fast placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-50 max-sm:h-11 touch:h-11 {heights} {variant ===
      'boxed'
        ? `rounded-ui border bg-surface px-3 ${error ? 'border-danger' : 'border-line-control focus:border-ink focus:shadow-[0_0_0_1px_var(--ui-ink)]'}`
        : `border-b bg-transparent px-1 ${error ? 'border-danger' : 'border-line-control focus:border-ink focus:shadow-[0_1px_0_0_var(--ui-ink)]'}`}"
      on:input={onInput}
      on:focus={onFocus}
      on:blur={onBlur}
      on:keydown={onKeydown}
      on:click={show}
    />
    <svg
      class="pointer-events-none absolute end-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.7" />
      <path d="M12 8v4l2.5 2.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    </svg>
    {#if open}
      <ul
        bind:this={listEl}
        in:pop
        out:pop
        id={listId}
        role="listbox"
        aria-label={label || listLabel}
        on:mousedown|preventDefault
        class="absolute start-0 top-full z-menu mt-1 max-h-56 w-full min-w-[8rem] overflow-y-auto rounded-ui border border-line bg-canvas p-1 shadow-overlay"
      >
        {#each options as option, index (option)}
          <!-- The keys belong to the field, which names this row through aria-activedescendant. -->
          <!-- svelte-ignore a11y-click-events-have-key-events -->
          <li
            id="{fieldId}-option-{index}"
            role="option"
            aria-selected={index === highlighted && !typed}
            class="flex min-h-8 cursor-pointer items-center justify-between rounded-ui px-3 text-sm tabular-nums transition-colors duration-fast max-sm:min-h-11 touch:min-h-11 {index ===
            highlighted
              ? 'bg-surface text-ink forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]'
              : 'text-ink-soft'} {option === value ? 'font-bold text-ink' : ''}"
            on:pointerdown|preventDefault
            on:click={() => pick(option)}
            on:pointermove={() => (highlighted = index)}
          >
            {format(option)}
            {#if option === value}
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="m20 6-11 11-5-5"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
  {#if error}
    <p id="{fieldId}-error" class="mt-1.5 text-xs text-danger-text"><bdi>{error}</bdi></p>
  {:else if hint}
    <p id="{fieldId}-hint" class="mt-1.5 text-xs text-ink-faint"><bdi>{hint}</bdi></p>
  {/if}
  <!-- The form gets the plain value, not the localised text the field shows. -->
  {#if name}<input type="hidden" {name} value={value || ''} {disabled} />{/if}
</div>
