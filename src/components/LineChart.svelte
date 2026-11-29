<script>
  /**
   * A few series over the same labels: months, days, releases. `labels` is the
   * x axis and `series` is `{ name, values }[]`, one value per label; a null
   * value leaves a gap in the line. `area` fills under each line and measures
   * from zero, as an area has to.
   *
   * The chart is one stop for the keyboard and speaks like a slider: arrows,
   * Home, End and PageUp/PageDown move between labels, and the values there are
   * read out and shown in the tooltip; Enter dispatches `select` as a click
   * does. A visually hidden table holds every number for a screen reader. Each
   * series has a marker shape as well as a colour, so the lines tell apart
   * without colour. The plot reads left to right in either direction, as
   * numbers and time do.
   *
   * markers: auto | always | never
   *
   * `label` names the chart and captions its table; `labelsHeading` heads the
   * label column ("Month"). `format` turns a value into text; otherwise the
   * `locale`'s digits are used. `min` and `max` pin the value axis.
   */
  import CartesianChart from './internal/CartesianChart.svelte';

  export let labels = [];
  export let series = [];
  export let label = '';
  export let description = '';
  export let height = 240;
  export let area = false;
  export let markers = 'auto';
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
  kind="line"
  {labels}
  {series}
  {label}
  {description}
  {height}
  {area}
  {markers}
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
