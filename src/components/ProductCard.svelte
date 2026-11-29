<script>
  /**
   * A product in a grid or a list: a picture, a name, a price, a rating, and a
   * place for actions. With `href` the whole card opens the product, through
   * one link on the name that stretches over the card; controls in the
   * `actions` slot sit above that link, so "Add to cart" stays its own button
   * and a screen reader hears one link named by the product, not a card full of
   * links. Without `href` the card is plain content.
   *
   * layout: vertical | horizontal
   *
   * `image` is the picture's URL, loaded lazily in a box of `ratio` (a CSS
   * aspect ratio, `1 / 1` by default) so the grid does not jump as pictures
   * arrive. `imageAlt` is empty by default because the name already says what
   * the product is; describe the picture only when it adds something. The
   * `media` slot replaces the picture.
   *
   * `price`, `compareAt`, `currency` and `locale` go to Price. `rating` (out of
   * `ratingMax`) draws a read-only Rating with `ratingCount` after it, spoken
   * through `countLabel(count)`. `badge` is a short word over the picture
   * ("New", "−20%"). `headingLevel` sets the name's heading, `h3` by default.
   */
  import Price from './Price.svelte';
  import Rating from './Rating.svelte';

  export let title = '';
  export let href = '';
  export let image = '';
  export let imageAlt = '';
  export let ratio = '1 / 1';
  export let description = '';
  export let price = null;
  export let compareAt = null;
  export let currency = 'USD';
  export let locale = undefined;
  export let rating = null;
  export let ratingMax = 5;
  export let ratingCount = null;
  export let countLabel = (count) => `${count} ${count === 1 ? 'review' : 'reviews'}`;
  export let badge = '';
  export let layout = 'vertical';
  export let headingLevel = 3;

  let className = '';
  export { className as class };

  $: heading = `h${Math.min(6, Math.max(2, Number(headingLevel) || 3))}`;
  $: horizontal = layout === 'horizontal';
  $: hasPrice = price !== null && price !== undefined && price !== '';
</script>

<article
  class="group relative flex min-w-0 overflow-hidden rounded-ui border border-line bg-canvas text-ink transition-colors duration-fast {href
    ? 'hover:border-line-strong'
    : ''} {horizontal ? 'flex-row items-stretch' : 'flex-col'} {className}"
>
  <div
    class="relative shrink-0 overflow-hidden bg-surface {horizontal ? 'w-28 sm:w-36' : 'w-full'}"
    style:aspect-ratio={horizontal ? undefined : ratio}
  >
    {#if $$slots.media}
      <slot name="media" />
    {:else if image}
      <img
        src={image}
        alt={imageAlt}
        loading="lazy"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover transition-transform duration-base {href
          ? 'group-hover:scale-[1.02]'
          : ''}"
      />
    {/if}
    {#if badge}
      <span
        class="absolute start-2 top-2 rounded-ui bg-canvas px-1.5 py-0.5 text-whisper font-bold uppercase tracking-widest text-ink shadow-rest"
        >{badge}</span
      >
    {/if}
  </div>

  <div class="flex min-w-0 flex-1 flex-col gap-1.5 p-3">
    <svelte:element this={heading} class="text-sm font-bold leading-snug">
      {#if href}
        <!-- The link's box covers the card, so a click anywhere opens the
             product; its focus ring is drawn on that box. -->
        <a
          {href}
          class="outline-none after:absolute after:inset-0 after:rounded-ui after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[var(--ui-focus)]"
          >{title}</a
        >
      {:else}
        {title}
      {/if}
    </svelte:element>
    {#if description}
      <p class="line-clamp-2 text-xs text-ink-soft">{description}</p>
    {/if}
    {#if rating !== null && rating !== undefined}
      <div class="flex items-center gap-1.5 text-xs text-ink-soft">
        <Rating value={rating} max={ratingMax} readonly allowHalf size="sm" />
        {#if ratingCount !== null && ratingCount !== undefined}
          <span class="tabular-nums"
            ><span aria-hidden="true">({ratingCount})</span><span class="sr-only">{countLabel(ratingCount)}</span></span
          >
        {/if}
      </div>
    {/if}
    <slot />
    {#if hasPrice || $$slots.actions}
      <div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1.5">
        {#if hasPrice}
          <Price amount={price} {compareAt} {currency} {locale} size="sm" />
        {/if}
        {#if $$slots.actions}
          <!-- Above the stretched link, so its buttons take their own clicks. -->
          <div class="relative z-10 flex items-center gap-2">
            <slot name="actions" />
          </div>
        {/if}
      </div>
    {/if}
  </div>
</article>
