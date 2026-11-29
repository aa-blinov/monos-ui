<script>
  /**
   * An amount of money in the `locale`'s currency format. `currency` is an ISO
   * code; an unknown code falls back to a plain number with two decimals, so a
   * typo never blanks a price.
   *
   * With `compareAt` above `amount` it is a sale: the old price is struck
   * through and the discount shows as a badge. A strike is not read out, so
   * the two amounts carry `nowLabel` and `wasLabel` for a screen reader
   * ("Now 79 €, was 99 €"). `discountLabel(percent)` writes the badge; set
   * `showDiscount` to false to leave it out.
   *
   * size: sm | md | lg
   */
  export let amount = 0;
  export let currency = 'USD';
  export let locale = undefined;
  export let compareAt = null;
  export let size = 'md';
  export let fractionDigits = null;
  export let showDiscount = true;
  export let nowLabel = 'Now';
  export let wasLabel = 'was';
  export let discountLabel = (percent) => `−${percent}%`;

  let className = '';
  export { className as class };

  $: formatter = (() => {
    const digits =
      fractionDigits === null || fractionDigits === undefined
        ? {}
        : { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits };
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency, ...digits });
    } catch {
      return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, ...digits });
    }
  })();
  $: now = Number(amount);
  $: was = compareAt === null || compareAt === undefined || compareAt === '' ? null : Number(compareAt);
  $: onSale = Number.isFinite(was) && Number.isFinite(now) && was > now;
  $: percent = onSale && was > 0 ? Math.round(((was - now) / was) * 100) : 0;

  const sizes = {
    sm: { now: 'text-sm', was: 'text-xs' },
    md: { now: 'text-lg', was: 'text-sm' },
    lg: { now: 'text-2xl', was: 'text-base' },
  };
  $: scale = sizes[size] || sizes.md;
</script>

<!-- Each amount is isolated, so right-to-left text does not move a currency
     sign or a minus to the wrong side of its digits. -->
<span class="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums {className}">
  <span class="font-bold text-ink {scale.now}">
    {#if onSale}<span class="sr-only">{`${nowLabel} `}</span>{/if}<bdi
      >{Number.isFinite(now) ? formatter.format(now) : ''}</bdi
    >
  </span>
  {#if onSale}
    <s class="text-ink-faint {scale.was}"
      ><span class="sr-only">{`${wasLabel} `}</span><bdi>{formatter.format(was)}</bdi></s
    >
    {#if showDiscount && percent > 0}
      <bdi class="rounded-ui border border-danger px-1.5 text-xs font-bold text-danger-text"
        >{discountLabel(percent)}</bdi
      >
    {/if}
  {/if}
</span>
