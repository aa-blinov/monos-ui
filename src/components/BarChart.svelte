<script>
  /**
   * Bars for amounts across labels: one series, several side by side, or
   * `stacked` into one bar per label. Positive values stack up from zero and
   * negative values down. Bars always start at zero, since a bar's length is its
   * value. `horizontal` lays the labels down the side, for long names and
   * rankings; its height then follows the number of labels unless set.
   *
   * orientation: vertical | horizontal
   *
   * `labels` and `series` (`{ name, values }[]`) work as in LineChart, and so
   * do the keyboard, the tooltip, `select` and the hidden table: arrows step
   * through the labels and the values there are read out.
   */
  import CartesianChart from './internal/CartesianChart.svelte';

  export let labels = [];
  export let series = [];
  export let label = '';
  export let description = '';
  export let height = null;
  export let orientation = 'vertical';
  export let stacked = false;
  export let min = null;
  export let max = null;
  export let format = null;
  export let locale = undefined;
  export let legend = true;
  export let labelsHeading = '';
  export let emptyLabel = 'No data';
  export let missingLabel = 'no value';

  let className = '';
  export { className as class };
</script>

<CartesianChart
  kind="bar"
  {labels}
  {series}
  {label}
  {description}
  {height}
  {orientation}
  {stacked}
  {min}
  {max}
  {format}
  {locale}
  {legend}
  {labelsHeading}
  {emptyLabel}
  {missingLabel}
  {className}
  on:select
/>
