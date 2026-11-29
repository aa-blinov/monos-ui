<script>
  /**
   * A site's footer. `columns` is `{ heading, links: { label, href }[] }[]`;
   * each column is a nav landmark named by its heading, so a screen reader can
   * jump to "Product" or "Company". The `brand` slot holds the logo and a line
   * about the site, the `newsletter` slot a sign-up form. The bottom row has
   * `legal` text (or the `legal` slot) and `legalLinks`, in a nav named
   * `legalLabel`. Columns stack on a phone.
   *
   * `headingLevel` sets the column headings' level (2 by default).
   */
  export let columns = [];
  export let legal = '';
  export let legalLinks = [];
  export let legalLabel = 'Legal';
  export let headingLevel = 2;

  let className = '';
  export { className as class };

  $: heading = `h${Math.min(6, Math.max(2, Number(headingLevel) || 2))}`;
</script>

<footer class="border-t border-line pt-10 text-sm {className}">
  <div class="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
    {#if $$slots.brand}
      <div class="col-span-2 min-w-0 md:col-span-1"><slot name="brand" /></div>
    {/if}
    {#each columns as column, c (c)}
      <nav aria-label={column.heading} class="min-w-0">
        <svelte:element this={heading} class="text-xs uppercase tracking-widest text-ink-faint"
          >{column.heading}</svelte:element
        >
        <ul class="mt-3 space-y-2">
          {#each column.links || [] as link, l (l)}
            <li>
              <a
                href={link.href}
                class="inline-block text-ink-soft transition-colors duration-fast hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] max-sm:py-1"
                >{link.label}</a
              >
            </li>
          {/each}
        </ul>
      </nav>
    {/each}
    {#if $$slots.newsletter}
      <div class="col-span-2 min-w-0 md:col-span-1"><slot name="newsletter" /></div>
    {/if}
  </div>

  {#if legal || $$slots.legal || legalLinks.length}
    <div
      class="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-6 text-xs text-ink-faint"
    >
      <div class="min-w-0">
        {#if $$slots.legal}<slot name="legal" />{:else}{legal}{/if}
      </div>
      {#if legalLinks.length}
        <nav aria-label={legalLabel}>
          <ul class="flex flex-wrap gap-x-4 gap-y-2">
            {#each legalLinks as link, l (l)}
              <li>
                <a
                  href={link.href}
                  class="transition-colors duration-fast hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)]"
                  >{link.label}</a
                >
              </li>
            {/each}
          </ul>
        </nav>
      {/if}
    </div>
  {/if}
</footer>
