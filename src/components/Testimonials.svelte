<script>
  /**
   * Several customer quotes, as a grid or a carousel. `items` is
   * `{ id, quote, name?, role?, company?, avatar?, rating? }[]`, each drawn as
   * a `Testimonial`.
   *
   * The grid fits as many columns as hold a readable quote. The carousel is the
   * kit's `Carousel`: one quote on a phone, two or three side by side on wider
   * screens, with its own keyboard, buttons and announcements; its labels pass
   * through as `previousLabel`, `nextLabel` and `slideLabel`. `label` names the
   * group either way.
   *
   * layout: grid | carousel
   */
  import Carousel from './Carousel.svelte';
  import Testimonial from './Testimonial.svelte';

  export let items = [];
  export let layout = 'grid';
  export let label = 'What customers say';
  export let ratingMax = 5;
  export let ratingLabel = (score, max) => `Rated ${score} out of ${max}`;
  export let previousLabel = 'Previous quote';
  export let nextLabel = 'Next quote';
  export let slideLabel = (n, total) => `${n} of ${total}`;

  let className = '';
  export { className as class };
</script>

{#if layout === 'carousel'}
  <Carousel
    {items}
    {label}
    {previousLabel}
    {nextLabel}
    {slideLabel}
    slideClass="w-full sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]"
    class={className}
    let:item
  >
    <Testimonial
      class="h-full"
      quote={item.quote}
      name={item.name}
      role={item.role}
      company={item.company}
      avatar={item.avatar}
      rating={item.rating ?? null}
      {ratingMax}
      {ratingLabel}
    />
  </Carousel>
{:else}
  <ul class="ui-testimonials m-0 grid list-none gap-4 p-0 {className}" aria-label={label}>
    {#each items as item, index (item.id ?? index)}
      <li class="flex min-w-0">
        <Testimonial
          class="w-full"
          quote={item.quote}
          name={item.name}
          role={item.role}
          company={item.company}
          avatar={item.avatar}
          rating={item.rating ?? null}
          {ratingMax}
          {ratingLabel}
        />
      </li>
    {/each}
  </ul>
{/if}

<style>
  .ui-testimonials {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  }
</style>
