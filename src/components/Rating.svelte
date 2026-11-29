<script context="module">
  let counter = 0;
</script>

<script>
  /**
   * A score out of `max` stars. `value` is bindable; 0 means not rated.
   *
   * Interactive, it is a WAI-ARIA radiogroup with one tab stop: Right/Up add a
   * star, Left/Down take one away, Home/End go to the first and the last, and
   * Space or Enter choose the focused star. A mouse hover previews the score
   * before the click; the preview is a courtesy, never the only way in, so a
   * tap or the keyboard choose directly. With `clearable`, choosing the
   * current score again clears it.
   *
   * `readonly` draws the score as an image with a spoken value and accepts a
   * fraction; `allowHalf` rounds it to the nearest half star instead of the
   * nearest whole one. Half stars are for display only.
   *
   * `starLabel(n, max)` names each star and `valueText(value, max)` speaks the
   * read-only score; both default to English.
   */
  import { createEventDispatcher, tick } from 'svelte';
  import { logicalKey } from '../floating.js';

  export let value = 0;
  export let max = 5;
  export let readonly = false;
  export let allowHalf = false;
  export let clearable = false;
  export let disabled = false;
  export let name = '';
  export let label = '';
  export let size = 'md';
  export let id = '';
  export let starLabel = (count, total) => `${count} of ${total} ${total === 1 ? 'star' : 'stars'}`;
  export let valueText = (score, total) => `Rated ${score} out of ${total}`;

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const fallbackId = `ui-rating-${++counter}`;
  $: fieldId = id || fallbackId;

  const sizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' };
  const hits = { sm: 'h-7 w-7', md: 'h-8 w-8', lg: 'h-9 w-9' };

  let root;
  let hover = 0;

  $: score = Math.max(0, Math.min(max, Number(value) || 0));
  $: shown = readonly ? (allowHalf ? Math.round(score * 2) / 2 : Math.round(score)) : hover || Math.round(score);
  $: stars = Array.from({ length: max }, (_, index) => {
    const fill = Math.max(0, Math.min(1, shown - index));
    return { count: index + 1, fill };
  });
  $: focusCount = Math.round(score) || 1;

  function choose(count) {
    if (readonly || disabled) return;
    const next = clearable && count === Math.round(score) ? 0 : count;
    if (next === value) return;
    value = next;
    dispatch('change', value);
  }

  async function move(count) {
    const next = Math.max(1, Math.min(max, count));
    if (next !== Math.round(score)) {
      value = next;
      dispatch('change', value);
    }
    await tick();
    root?.querySelectorAll('[role="radio"]')[next - 1]?.focus();
  }

  function onKeydown(event, count) {
    if (disabled) return;
    const key = logicalKey(event);
    if (key === 'ArrowRight' || key === 'ArrowUp') void move(count + 1);
    else if (key === 'ArrowLeft' || key === 'ArrowDown') void move(count - 1);
    else if (key === 'Home') void move(1);
    else if (key === 'End') void move(max);
    else if (key === ' ' || key === 'Enter') choose(count);
    else return;
    event.preventDefault();
  }

  // A finger has no hover; a preview set by a tap would stick until the next touch.
  function onEnter(event, count) {
    if (event.pointerType === 'mouse' && !disabled) hover = count;
  }
</script>

<div class={className}>
  {#if label}
    <p id="{fieldId}-label" class="mb-1.5 text-xs uppercase tracking-widest text-ink-soft">{label}</p>
  {/if}
  {#if readonly}
    <div
      role="img"
      aria-label={valueText(allowHalf ? Math.round(score * 2) / 2 : Math.round(score), max)}
      class="inline-flex items-center gap-0.5"
    >
      {#each stars as star}
        <span class="relative inline-flex {sizes[size] || sizes.md}" aria-hidden="true">
          <svg class="absolute inset-0 h-full w-full text-line-strong" viewBox="0 0 24 24" fill="none">
            <path
              d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
          </svg>
          {#if star.fill > 0}
            <span class="absolute inset-y-0 start-0 overflow-hidden" style="width: {star.fill * 100}%">
              <svg class="h-full text-warning {sizes[size] || sizes.md}" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          {/if}
        </span>
      {/each}
    </div>
  {:else}
    <!-- The radios inside carry the roving tab stop; the group is not one. -->
    <!-- svelte-ignore a11y-interactive-supports-focus -->
    <div
      bind:this={root}
      role="radiogroup"
      aria-labelledby={label ? `${fieldId}-label` : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      class="inline-flex items-center {disabled ? 'cursor-not-allowed opacity-50' : ''}"
      on:pointerleave={() => (hover = 0)}
    >
      {#each stars as star}
        {@const checked = star.count === Math.round(score)}
        <button
          type="button"
          role="radio"
          aria-checked={checked ? 'true' : 'false'}
          aria-label={starLabel(star.count, max)}
          tabindex={star.count === focusCount ? 0 : -1}
          {disabled}
          class="inline-flex items-center justify-center rounded-ui outline-none transition-colors duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ui-focus)] disabled:cursor-not-allowed max-sm:h-11 touch:h-11 max-sm:w-11 touch:w-11 {hits[
            size
          ] || hits.md} {star.fill > 0 ? 'text-warning' : 'text-line-strong hover:text-ink-faint'}"
          on:click={() => choose(star.count)}
          on:keydown={(event) => onKeydown(event, star.count)}
          on:pointerenter={(event) => onEnter(event, star.count)}
        >
          <svg
            class={sizes[size] || sizes.md}
            viewBox="0 0 24 24"
            fill={star.fill > 0 ? 'currentColor' : 'none'}
            aria-hidden="true"
          >
            <path
              d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      {/each}
    </div>
  {/if}
</div>

<!-- A hidden field carries the value into a native form and SvelteKit form actions,
     which never see the custom control itself. -->
{#if name}<input type="hidden" {name} {value} {disabled} />{/if}
