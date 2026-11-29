<script context="module">
  let counter = 0;

  // An amount is a finite number or a decimal string; '' and booleans are not,
  // though Number() would turn them into 0 and 1.
  function toAmount(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    // Only plain decimals: Number() would also read '0x10' as 16 and '1e3' as 1000.
    if (typeof value === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(value)) return Number(value);
    return null;
  }

  // A plan has a yearly amount only when the number is there; null means "monthly only".
  function hasYearlyAmount(price) {
    return typeof price === 'object' && price !== null && toAmount(price.yearly) !== null;
  }

  // The share a yearly price saves against twelve monthly ones, rounded down so it
  // is never overstated. A free year or a whole saving is no offer to announce.
  export function yearlySaving(price) {
    if (!hasYearlyAmount(price)) return 0;
    const monthly = toAmount(price.monthly);
    const yearly = toAmount(price.yearly);
    if (!(monthly > 0) || !(yearly > 0)) return 0;
    // A hair above zero before rounding down: 1 - 96 / 120 is 0.19999… in floats.
    const saving = Math.floor((1 - yearly / (monthly * 12)) * 100 + 1e-9);
    return saving > 0 && saving < 100 ? saving : 0;
  }
</script>

<script>
  /**
   * Plans side by side with a Monthly / Yearly switch, for a pricing page.
   * `plans` is `{ id, name, description?, price, currency?, cta?, highlighted?,
   * badge?, features? }[]`. `price` is `{ monthly, yearly }`, a single number
   * for both periods, or a string such as "Custom"; `cta` is `{ label, href }`;
   * `features` is a list of strings shown under the price.
   *
   * The switch is bound to `period`. When a yearly price saves against twelve
   * monthly ones, the switch shows `saveLabel(percent)` for the best saving and
   * each plan says its own, so the saving is read, not only seen. A
   * `highlighted` plan has a heavier frame and a word (`badge`, or
   * `recommendedLabel`), never colour alone. Prices use `Price`, so they follow
   * `locale`.
   *
   * `features` on the table (`{ label, group?, values: { [planId]: true | false
   * | string } }[]`) adds a comparison table under the plans: row headers, a
   * header that sticks under `stickyOffset` while the table scrolls with the
   * page, and "Included" / "Not included" spoken for the marks. On a phone it
   * becomes one list per plan instead of a sideways scroll.
   *
   * With `name`, the plans become a radio group to choose one in a form: the
   * call-to-action links give way to the choice, `value` is bound to the chosen
   * plan's id and a native radio sends it. Otherwise a click on a plan's link
   * dispatches `select` (`{ plan, period }`) and follows its `href`.
   *
   * period: monthly | yearly
   */
  import { createEventDispatcher } from 'svelte';
  import Price from './Price.svelte';
  import SegmentedControl from './SegmentedControl.svelte';

  export let plans = [];
  export let features = [];
  export let period = 'monthly';
  export let value = '';
  export let name = '';
  export let label = 'Plans';
  export let locale = undefined;
  export let headingLevel = 3;
  export let showPeriodSwitch = true;
  export let periodLabel = 'Billing period';
  export let monthlyLabel = 'Monthly';
  export let yearlyLabel = 'Yearly';
  export let perMonthLabel = 'per month';
  export let perYearLabel = 'per year';
  export let saveLabel = (percent) => `Save ${percent}%`;
  export let recommendedLabel = 'Recommended';
  export let compareLabel = 'Compare plans';
  export let featureHeading = 'Feature';
  export let includedLabel = 'Included';
  export let notIncludedLabel = 'Not included';
  export let selectedLabel = 'Selected';
  export let stickyOffset = '0px';

  let className = '';
  export { className as class };

  const dispatch = createEventDispatcher();
  const uid = ++counter;
  const captionId = `ui-pricing-caption-${uid}`;

  $: tag = `h${Math.min(6, Math.max(2, Number(headingLevel) || 3))}`;
  $: hasYearly = plans.some((plan) => hasYearlyAmount(plan.price));
  $: bestSaving = Math.max(0, ...plans.map((plan) => yearlySaving(plan.price)));
  $: periodOptions = [
    { value: 'monthly', label: monthlyLabel },
    { value: 'yearly', label: bestSaving ? `${yearlyLabel} · ${saveLabel(bestSaving)}` : yearlyLabel },
  ];

  // Reactive, so a new period, locale or label redraws every price: the markup
  // calls these, and a plain function would hide what they read.
  // A number for an amount, a word ("Custom") as it is, or null.
  $: amountOf = (plan) => {
    const price = plan.price;
    if (price === null || price === undefined) return null;
    if (typeof price !== 'object') return toAmount(price) ?? (typeof price === 'string' && price.trim() ? price : null);
    if (period === 'yearly' && hasYearlyAmount(price)) return toAmount(price.yearly);
    const monthly = price.monthly;
    return toAmount(monthly) ?? (typeof monthly === 'string' && monthly.trim() ? monthly : null);
  };
  $: suffixOf = (plan) => {
    const amount = amountOf(plan);
    if (typeof amount !== 'number') return '';
    return period === 'yearly' && hasYearlyAmount(plan.price) ? perYearLabel : perMonthLabel;
  };
  $: savingOf = (plan) => (period === 'yearly' ? yearlySaving(plan.price) : 0);

  $: groups = (() => {
    const out = [];
    for (const row of features) {
      const group = row.group || '';
      let current = out.at(-1);
      if (!current || current.name !== group) {
        current = { name: group, rows: [] };
        out.push(current);
      }
      current.rows.push(row);
    }
    return out;
  })();

  // Ids come from the position: plan ids may be in any script or differ only in
  // punctuation, and two cards must never share an id.
  const planId = (index) => `ui-pricing-${uid}-${index}`;

  function choose(plan) {
    value = plan.id;
    dispatch('select', { plan, period });
  }

  const linkBase =
    'inline-flex min-h-11 w-full items-center justify-center rounded-ui px-4 text-sm uppercase tracking-widest transition-[color,background-color,border-color,box-shadow] duration-fast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]';
  const links = {
    primary: `${linkBase} border border-ink bg-ink font-bold text-canvas hover:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ui-ink)_18%,transparent)] forced-colors:border-[LinkText] forced-colors:text-[LinkText]`,
    secondary: `${linkBase} border border-line-control text-ink hover:border-ink-faint hover:bg-surface`,
  };
</script>

<div class="min-w-0 {className}">
  {#if showPeriodSwitch && hasYearly}
    <div class="mb-6 flex justify-center">
      <SegmentedControl label={periodLabel} options={periodOptions} bind:value={period} size="sm" />
    </div>
  {/if}

  <svelte:element
    this={name ? 'fieldset' : 'div'}
    class="ui-pricing-grid m-0 grid min-w-0 gap-4 border-0 p-0"
    role={name ? undefined : 'list'}
    aria-label={name ? undefined : label}
  >
    {#if name}<legend class="sr-only">{label}</legend>{/if}
    {#each plans as plan, index (plan.id)}
      <div
        role={name ? undefined : 'listitem'}
        class="ui-pricing-card relative flex min-w-0 flex-col rounded-ui bg-canvas p-6 {plan.highlighted
          ? 'border-2 border-ink shadow-lift'
          : 'border border-line'} {name
          ? 'cursor-pointer transition-[border-color,box-shadow] duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ui-focus)]'
          : ''} {name && value === plan.id ? 'ring-2 ring-ink ring-offset-2 ring-offset-[var(--ui-bg)]' : ''}"
        data-plan={plan.id}
      >
        {#if name}
          <!-- The radio covers the whole card, so a click anywhere on it chooses
               the plan, and it is named by the plan's heading and price. -->
          <input
            type="radio"
            class="absolute inset-0 z-[2] m-0 h-full w-full cursor-pointer appearance-none rounded-ui opacity-0"
            {name}
            value={plan.id}
            checked={value === plan.id}
            aria-labelledby="{planId(index)}-name"
            aria-describedby="{planId(index)}-price"
            on:change={() => choose(plan)}
          />
        {/if}
        {#if plan.highlighted || plan.badge}
          <span
            class="absolute -top-3 start-6 rounded-full border border-ink bg-ink px-2.5 py-0.5 text-whisper font-bold uppercase tracking-widest text-canvas forced-colors:border-[CanvasText]"
            >{plan.badge || recommendedLabel}</span
          >
        {/if}
        <!-- Five fixed slots, empty or not, so the cards in a row share their row
             heights and every price, button and list starts on one line. -->
        <div>
          <div class="flex items-start justify-between gap-3">
            <svelte:element this={tag} id="{planId(index)}-name" class="text-base font-bold tracking-tight text-ink"
              >{plan.name}</svelte:element
            >
            {#if name && value === plan.id}
              <span class="text-whisper font-bold uppercase tracking-widest text-ink">{selectedLabel}</span>
            {/if}
          </div>
          {#if plan.description}
            <p class="mt-1.5 text-xs leading-relaxed text-ink-soft">{plan.description}</p>
          {/if}
        </div>

        <div>
          <div id="{planId(index)}-price" class="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            {#if typeof amountOf(plan) === 'number'}
              <Price
                amount={amountOf(plan)}
                currency={plan.currency || 'USD'}
                {locale}
                size="lg"
                fractionDigits={Number.isInteger(amountOf(plan)) ? 0 : null}
              />
              {#if suffixOf(plan)}
                <span class="text-xs text-ink-soft">{suffixOf(plan)}</span>
              {/if}
            {:else if amountOf(plan)}
              <span class="text-2xl font-bold tracking-tight text-ink">{amountOf(plan)}</span>
            {/if}
          </div>
          <p class="mt-1 min-h-[1.25rem] text-xs text-success-text">
            {#if savingOf(plan)}<bdi>{saveLabel(savingOf(plan))}</bdi>{/if}
          </p>
        </div>

        <div>
          {#if !name && plan.cta}
            <a
              href={plan.cta.href}
              class="mt-5 {plan.highlighted ? links.primary : links.secondary}"
              on:click={() => dispatch('select', { plan, period })}
            >
              {plan.cta.label}
            </a>
          {/if}
        </div>

        <div>
          {#if plan.features?.length}
            <ul class="mt-6 space-y-2.5 border-t border-line pt-5 text-sm text-ink">
              {#each plan.features as feature, index (index)}
                <li class="flex items-start gap-2.5">
                  <svg class="mt-0.5 h-4 w-4 shrink-0 text-ink" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="m5 12.5 4.5 4.5L19 7.5"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <span class="min-w-0">{feature}</span>
                </li>
              {/each}
            </ul>
          {/if}
        </div>

        <div>
          {#if groups.length}
            <!-- On a phone the comparison is a list in each plan, not a sideways table. -->
            <div class="mt-6 space-y-4 border-t border-line pt-5 text-xs sm:hidden">
              {#each groups as group, g (g)}
                <div>
                  {#if group.name}
                    <p class="mb-2 font-bold uppercase tracking-widest text-ink">{group.name}</p>
                  {/if}
                  <dl class="space-y-2">
                    {#each group.rows as row, r (r)}
                      <div class="flex items-start justify-between gap-3">
                        <dt class="min-w-0 text-ink-soft">{row.label}</dt>
                        <dd class="m-0 shrink-0 text-end text-ink">
                          {#if row.values?.[plan.id] === true}
                            <svg class="inline h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path
                                d="m5 12.5 4.5 4.5L19 7.5"
                                stroke="currentColor"
                                stroke-width="2"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              />
                            </svg><span class="sr-only">{includedLabel}</span>
                          {:else if !row.values?.[plan.id]}
                            <svg
                              class="inline h-4 w-4 text-ink-faint"
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path d="M7 12h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                            </svg><span class="sr-only">{notIncludedLabel}</span>
                          {:else}
                            <bdi>{row.values[plan.id]}</bdi>
                          {/if}
                        </dd>
                      </div>
                    {/each}
                  </dl>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/each}
  </svelte:element>

  {#if groups.length}
    <div class="mt-10 hidden sm:block">
      <table class="w-full table-fixed border-collapse text-sm" aria-labelledby={captionId}>
        <caption id={captionId} class="mb-3 text-start text-base font-bold tracking-tight text-ink"
          >{compareLabel}</caption
        >
        <thead>
          <tr>
            <th
              scope="col"
              class="sticky z-[1] w-[34%] border-b border-line bg-canvas py-3 pe-3 text-start text-xs font-normal uppercase tracking-widest text-ink-soft"
              style="top: {stickyOffset}">{featureHeading}</th
            >
            {#each plans as plan (plan.id)}
              <th
                scope="col"
                class="sticky z-[1] border-b border-line bg-canvas px-3 py-3 text-center text-sm font-bold text-ink"
                style="top: {stickyOffset}">{plan.name}</th
              >
            {/each}
          </tr>
        </thead>
        {#each groups as group, g (g)}
          <tbody>
            {#if group.name}
              <tr>
                <th
                  scope="rowgroup"
                  colspan={plans.length + 1}
                  class="pb-2 pt-6 text-start text-xs font-bold uppercase tracking-widest text-ink">{group.name}</th
                >
              </tr>
            {/if}
            {#each group.rows as row, index (index)}
              <tr class="border-b border-line">
                <th scope="row" class="py-3 pe-3 text-start font-normal text-ink-soft">{row.label}</th>
                {#each plans as plan (plan.id)}
                  <td class="px-3 py-3 text-center text-ink">
                    {#if row.values?.[plan.id] === true}
                      <svg class="mx-auto h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                          d="m5 12.5 4.5 4.5L19 7.5"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg><span class="sr-only">{includedLabel}</span>
                    {:else if !row.values?.[plan.id]}
                      <svg class="mx-auto h-4 w-4 text-ink-faint" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M7 12h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                      </svg><span class="sr-only">{notIncludedLabel}</span>
                    {:else}
                      <bdi>{row.values[plan.id]}</bdi>
                    {/if}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        {/each}
      </table>
    </div>
  {/if}
</div>

<style>
  /* As many columns as fit at a readable width, so three or four plans line up
     on a desk and stack on a phone without a breakpoint per count. */
  .ui-pricing-grid {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    padding-top: 0.75rem;
  }
  /* Where subgrid works, each card spans five rows of the list's grid and
     shares them with its neighbours; elsewhere the cards stay plain columns. */
  @supports (grid-template-rows: subgrid) {
    .ui-pricing-card {
      display: grid;
      grid-row: span 5;
      grid-template-rows: subgrid;
      row-gap: 0;
    }
  }
</style>
