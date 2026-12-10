<script>
  /**
   * One quote from a customer: the words, who said them, and an optional
   * rating. It is a `figure` with a `blockquote` and a `figcaption`, so a
   * screen reader hears the quote and then its source. `quote` is plain text;
   * the default slot replaces it for richer markup.
   *
   * `name`, `role` and `company` make the caption ("Ada Byron, Engineer,
   * Analytical Co."); `avatar` is a picture URL, and without one the initials
   * show. `rating` (out of `ratingMax`) draws read-only stars that say
   * `ratingLabel(score, max)`.
   *
   * variant: card | plain
   * size:    md | lg
   */
  import Avatar from './Avatar.svelte';
  import Rating from './Rating.svelte';

  export let quote = '';
  export let name = '';
  export let role = '';
  export let company = '';
  export let avatar = '';
  export let rating = null;
  export let ratingMax = 5;
  export let ratingLabel = (score, max) => `Rated ${score} out of ${max}`;
  export let variant = 'card';
  export let size = 'md';

  let className = '';
  export { className as class };

  $: source = [role, company].filter(Boolean).join(', ');
  // An empty or unreadable rating is no rating, not zero stars said aloud.
  $: hasRating = rating !== null && rating !== undefined && rating !== '' && Number.isFinite(Number(rating));
</script>

<figure
  class="m-0 flex min-w-0 flex-col {variant === 'plain'
    ? ''
    : 'rounded-ui border border-line bg-canvas p-6'} {className}"
>
  {#if hasRating}
    <!-- Half stars, so a 4.5 is drawn and spoken as 4.5 rather than rounded up to 5. -->
    <Rating value={Number(rating)} max={ratingMax} readonly allowHalf size="sm" valueText={ratingLabel} class="mb-4" />
  {/if}
  <blockquote
    class="m-0 flex-1 text-ink {size === 'lg'
      ? 'text-lg leading-relaxed tracking-tight sm:text-xl'
      : 'text-sm leading-relaxed'}"
  >
    {#if $$slots.default}
      <slot />
    {:else}
      <p class="m-0">{quote}</p>
    {/if}
  </blockquote>
  {#if name || source}
    <figcaption class="mt-5 flex min-w-0 items-center gap-3">
      {#if name}
        <!-- The name is written beside it, so the picture is not read a second time. -->
        <span class="shrink-0" aria-hidden="true">
          <Avatar src={avatar} {name} size={size === 'lg' ? 'md' : 'sm'} />
        </span>
      {/if}
      <span class="min-w-0">
        {#if name}<span class="block truncate text-sm font-bold text-ink" dir="auto">{name}</span>{/if}
        {#if source}<span class="block truncate text-xs text-ink-soft" dir="auto">{source}</span>{/if}
      </span>
    </figcaption>
  {/if}
</figure>
