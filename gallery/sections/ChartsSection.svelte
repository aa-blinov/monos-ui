<script>
  import { locale } from '../locale.js';
  import { BarChart, DonutChart, Heatmap, LineChart, Stat } from '../../src/index.js';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const notes = [
    { name: 'Created', values: [42, 51, 48, 63, 71, 66, 58, 74, 88, 92, 85, 97] },
    { name: 'Edited', values: [120, 132, 128, 141, 150, 162, 155, null, 171, 180, 176, 190] },
    { name: 'Archived', values: [12, 18, 15, 22, 19, 25, 28, 31, 26, 34, 30, 37] },
  ];
  const storage = [{ name: 'Storage, GB', values: [1.2, 1.4, 1.5, 1.9, 2.1, 2.2, 2.6, 2.8, 3.0, 3.1, 3.4, 3.6] }];

  const weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];
  const effort = [
    { name: 'Writing', values: [12, 15, 9, 14, 18, 11] },
    { name: 'Review', values: [5, 6, 8, 4, 7, 9] },
    { name: 'Meetings', values: [8, 7, 10, 9, 6, 8] },
  ];
  const balance = [{ name: 'Net', values: [4, -2, 6, 3, -5, 7] }];

  const folders = ['Work', 'Personal notes and journal', 'Reading list', 'Recipes', 'Trip to Porto', 'Archive'];
  const folderSizes = [{ name: 'Notes', values: [184, 132, 96, 41, 27, 310] }];

  const time = [
    { label: 'Writing', value: 18.5 },
    { label: 'Reading', value: 9 },
    { label: 'Planning', value: 6.25 },
    { label: 'Meetings', value: 4.5 },
    { label: 'Other', value: 2 },
  ];

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['6', '8', '10', '12', '14', '16', '18', '20', '22'];
  // A fixed pattern, so the picture is the same on every visit: busy mornings on weekdays, quiet weekends.
  const activity = days.map((_, d) =>
    hours.map((__, h) => {
      if (d === 2 && h === 8) return null;
      const weekday = d < 5 ? 1 : 0.35;
      const peak = Math.exp(-((h - 2.2) ** 2) / 3) + 0.6 * Math.exp(-((h - 5.5) ** 2) / 2);
      return Math.round(weekday * peak * 24 + ((d * 7 + h * 3) % 5));
    }),
  );

  let picked = '';
</script>

<section id="charts" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Charts</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    Lines, bars, a ring and a heat grid, drawn in SVG with no dependency. Each is one stop for the keyboard: arrows step
    through the points and the values are spoken and shown, and a hidden table holds every number. Series colours come
    from the theme; line series also differ by marker shape.
  </p>

  <div class="mt-6 grid gap-x-10 gap-y-10 lg:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Line</h3>
      <LineChart
        locale={$locale}
        class="mt-3"
        label="Notes by month"
        labelsHeading="Month"
        labels={months}
        series={notes}
        on:select={(event) => (picked = `Line: ${event.detail.label}`)}
      />
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Area</h3>
      <div class="mt-3 grid gap-4 sm:grid-cols-[10rem_1fr]">
        <Stat label="Storage" value="3.6" unit="GB" delta={6} deltaLabel="vs last month" />
        <LineChart
          locale={$locale}
          label="Storage used by month"
          labelsHeading="Month"
          labels={months}
          series={storage}
          area
          height={180}
          format={(value) => `${value} GB`}
        />
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Bars, side by side and stacked</h3>
      <div class="mt-3 grid gap-6 sm:grid-cols-2">
        <BarChart
          locale={$locale}
          label="Hours by week"
          labelsHeading="Week"
          labels={weeks}
          series={effort}
          height={200}
        />
        <BarChart
          locale={$locale}
          label="Hours by week, stacked"
          labelsHeading="Week"
          labels={weeks}
          series={effort}
          stacked
          height={200}
        />
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Negative values</h3>
      <BarChart
        locale={$locale}
        class="mt-3"
        label="Net notes by week"
        labelsHeading="Week"
        labels={weeks}
        series={balance}
        height={200}
      />
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Horizontal</h3>
      <BarChart
        locale={$locale}
        class="mt-3"
        label="Notes by folder"
        labelsHeading="Folder"
        labels={folders}
        series={folderSizes}
        orientation="horizontal"
        on:select={(event) => (picked = `Folder: ${event.detail.label}`)}
      />
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Donut</h3>
      <DonutChart
        locale={$locale}
        class="mt-3"
        label="Time this week"
        labelsHeading="Activity"
        centerLabel="Hours"
        items={time}
        on:select={(event) => (picked = `Donut: ${event.detail.item.label}`)}
      />
    </div>
    <div class="min-w-0 lg:col-span-2">
      <h3 class="text-sm font-bold">Heatmap</h3>
      <Heatmap
        locale={$locale}
        class="mt-3"
        label="Edits by weekday and hour"
        rows={days}
        columns={hours}
        values={activity}
        format={(value) => `${value} edits`}
        on:select={(event) => (picked = `Heatmap: ${days[event.detail.row]} ${hours[event.detail.column]}:00`)}
      />
    </div>
  </div>
  <p class="mt-4 text-xs text-ink-faint" aria-live="polite">
    {picked ? `Selected ${picked}` : 'Click a point or press Enter on a chart.'}
  </p>
</section>
