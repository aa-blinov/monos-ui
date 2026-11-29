<script>
  import {
    Badge,
    BarChart,
    Button,
    Card,
    Checkbox,
    CodeBlock,
    ColorPicker,
    Notice,
    SegmentedControl,
    Select,
    TextField,
    checkTheme,
    copyText,
    fixTheme,
    themeCss,
    themeNames,
    themes,
    toast,
  } from '../../src/index.js';
  import { locale } from '../locale.js';

  const ROLES = [
    ['bg', 'Page'],
    ['surface', 'Card'],
    ['surface2', 'Pressed surface'],
    ['ink', 'Ink'],
    ['inkSoft', 'Soft ink'],
    ['inkFaint', 'Faint ink'],
    ['inkMuted', 'Muted ink'],
    ['line', 'Hairline'],
    ['accent', 'Accent'],
    ['danger', 'Danger'],
    ['warning', 'Warning'],
    ['success', 'Success'],
    ['info', 'Info'],
  ];
  const MODE_NAMES = { light: 'Light', dark: 'Dark' };
  // The preview's own theme name: only the two preview boxes carry it, so the
  // injected blocks cannot reach the rest of the page.
  const PREVIEW = 'gallery-brand-preview';
  const NAME_RULE = /^[a-z][a-z0-9-]{0,39}$/;

  const clone = (value) => JSON.parse(JSON.stringify(value));

  let base = 'github';
  let theme = clone(themes[base]);
  let editing = 'light';
  let name = 'brand';
  let showAll = false;
  let showCss = false;

  function load(id) {
    theme = clone(themes[id]);
  }

  // Starting from another built-in theme replaces the edits, as the label says.
  let loaded = base;
  $: if (base !== loaded) {
    loaded = base;
    load(base);
  }

  $: report = checkTheme(theme);
  $: passed = report.results.filter((result) => result.pass).length;
  $: shown = showAll ? report.results : report.results.filter((result) => !result.pass);
  $: nameError = NAME_RULE.test(name) ? '' : 'Lowercase letters, digits and hyphens, starting with a letter.';
  $: previewCss = report.invalid.length ? '' : themeCss(PREVIEW, theme);
  $: exportCss = report.invalid.length || nameError ? '' : themeCss(name, theme);
  // The fix is offered only when it would leave fewer failing checks.
  $: fixed = report.invalid.length || report.pass ? null : fixTheme(theme);
  $: fixedFailures = fixed ? checkTheme(fixed).failures : report.failures;
  $: canFix = fixed !== null && fixedFailures < report.failures;
  $: statusFails = report.results.some((result) => result.rule === 'status' && !result.pass);

  // The built-in themes' colour for this role, so a person can borrow one. A
  // colour of their own comes from the picker's panel, which adds its own radio,
  // and the hex under each row shows the value either way.
  $: swatchesFor = (key) => {
    const options = [];
    for (const id of themeNames) {
      const value = themes[id][editing][key];
      if (!options.some((option) => option.value.toLowerCase() === value.toLowerCase())) {
        options.push({ value, label: themes[id].name });
      }
    }
    return options;
  };

  // One stylesheet in the head for the preview. It is rewritten on every change
  // and removed with the section, so no rule outlives the page that made it.
  function sheet(node, css) {
    const style = document.createElement('style');
    style.dataset.galleryTheme = PREVIEW;
    style.textContent = css;
    document.head.appendChild(style);
    return {
      update(next) {
        style.textContent = next;
      },
      destroy() {
        style.remove();
      },
    };
  }

  async function copyCss() {
    if (!exportCss) return;
    const ok = await copyText(exportCss);
    toast(
      ok ? { title: 'CSS copied', description: `[data-theme="${name}"]` } : { title: 'Copy failed', tone: 'danger' },
    );
  }

  function fix() {
    if (canFix) theme = fixed;
  }

  const chartLabels = ['Mon', 'Tue', 'Wed', 'Thu'];
  const chartSeries = [
    { name: 'Notes', values: [4, 6, 5, 8] },
    { name: 'Edits', values: [7, 5, 8, 6] },
    { name: 'Shares', values: [2, 3, 2, 4] },
  ];
</script>

<section id="theme-builder" class="mt-12 scroll-mt-20" use:sheet={previewCss}>
  <h2 class="text-lg font-bold tracking-tight">Your theme</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    Start from a built-in theme, change any role in light and dark, and watch real components and the contrast report
    follow. The report holds your colours to the same rules the six built-in themes pass. Copy the CSS, add it after the
    kit's styles, and set <code>data-theme</code> on the root.
  </p>

  <div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
    <div class="min-w-0 space-y-5">
      <div class="flex flex-wrap items-end gap-3">
        <div class="w-40">
          <Select
            label="Start from"
            bind:value={base}
            options={themeNames.map((id) => ({ value: id, label: themes[id].name }))}
            size="sm"
          />
        </div>
        <div class="w-40">
          <SegmentedControl
            label="Editing"
            full
            bind:value={editing}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            size="sm"
          />
        </div>
      </div>

      <div class="space-y-4">
        {#each ROLES as [key, roleLabel] (key)}
          <div>
            <ColorPicker
              label={`${roleLabel} (${MODE_NAMES[editing]})`}
              bind:value={theme[editing][key]}
              swatches={swatchesFor(key)}
              allowCustom
              size="sm"
            />
            <p class="mt-1 text-whisper tabular-nums text-ink-faint"><bdi>{theme[editing][key]}</bdi></p>
          </div>
        {/each}
      </div>
    </div>

    <div class="min-w-0 space-y-6">
      {#if report.invalid.length}
        <!-- Without valid colours there is no theme to draw, and a preview would only show the page's. -->
        <div class="rounded-ui border border-dashed border-line p-6 text-sm text-ink-soft" role="status">
          <p class="font-bold text-ink">Fix the invalid colours to see the preview</p>
          <p class="mt-1 text-xs">
            <bdi>{report.invalid.join(', ')}</bdi>
          </p>
        </div>
      {:else}
        <div class="grid gap-4 xl:grid-cols-2">
          {#each ['light', 'dark'] as mode (mode)}
            <div
              data-theme={PREVIEW}
              data-mode={mode}
              role="group"
              aria-label={`${MODE_NAMES[mode]} preview`}
              class="min-w-0 space-y-4 rounded-ui border border-line bg-canvas p-4 text-ink"
            >
              <p class="text-xs uppercase tracking-widest text-ink-soft">{MODE_NAMES[mode]}</p>
              <div class="flex flex-wrap gap-2">
                <Button size="sm">Save</Button>
                <Button size="sm" variant="secondary">Cancel</Button>
                <Button size="sm" variant="danger">Delete</Button>
              </div>
              <TextField label="Title" value="Weekly notes" hint="Shown at the top of the note." size="sm" />
              <Checkbox checked>Share with the team</Checkbox>
              <div class="flex flex-wrap gap-2">
                <Badge tone="accent">Accent</Badge>
                <Badge tone="success">Done</Badge>
                <Badge tone="warning">Due soon</Badge>
                <Badge tone="danger">Overdue</Badge>
              </div>
              <Notice tone="info" title="Synced">Every change is saved as you type.</Notice>
              <Card padding="sm">
                <p class="text-sm">Trip to Porto</p>
                <p class="text-xs text-ink-soft">Travel, March</p>
                <p class="text-xs text-ink-faint">Edited yesterday</p>
              </Card>
              <BarChart
                label={`${MODE_NAMES[mode]} preview chart`}
                labelsHeading="Day"
                labels={chartLabels}
                series={chartSeries}
                height={140}
                locale={$locale}
              />
            </div>
          {/each}
        </div>
      {/if}

      <div>
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <h3 class="text-sm font-bold">Contrast</h3>
          <!-- Isolated: an English sentence that opens on a number would move the number to the end in RTL. -->
          <p class="text-xs text-ink-soft" aria-live="polite">
            <bdi
              >{report.invalid.length
                ? `${report.invalid.length} colours are not #rrggbb values`
                : `${passed} of ${report.results.length} checks pass`}</bdi
            >
          </p>
        </div>
        <div class="mt-2 text-xs">
          <Checkbox bind:checked={showAll}>Show every check</Checkbox>
        </div>
        {#if shown.length}
          <!-- A scrolling box has to take focus, or a keyboard cannot scroll it. -->
          <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
          <div
            class="mt-3 max-h-[28rem] overflow-auto rounded-ui border border-line"
            role="region"
            aria-label="Contrast checks"
            tabindex="0"
          >
            <table class="w-full text-start text-xs">
              <caption class="sr-only">Contrast checks for the theme</caption>
              <thead class="sticky top-0 bg-surface text-ink-soft">
                <tr>
                  <th scope="col" class="px-3 py-2 text-start font-normal">Mode</th>
                  <th scope="col" class="px-3 py-2 text-start font-normal">Check</th>
                  <th scope="col" class="px-3 py-2 text-start font-normal">Colours</th>
                  <th scope="col" class="px-3 py-2 text-end font-normal">Ratio</th>
                  <th scope="col" class="px-3 py-2 text-end font-normal">Needs</th>
                  <th scope="col" class="px-3 py-2 text-start font-normal">Result</th>
                </tr>
              </thead>
              <tbody>
                {#each shown as result, index (index)}
                  <tr class="border-t border-line">
                    <td class="px-3 py-1.5">{MODE_NAMES[result.mode]}</td>
                    <td class="px-3 py-1.5">{result.label}</td>
                    <td class="px-3 py-1.5">
                      {#if result.fg}
                        <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            class="inline-block h-3 w-3 rounded-sm border border-line"
                            style="background: {result.fg}"
                            aria-hidden="true"
                          ></span>
                          <span
                            class="inline-block h-3 w-3 rounded-sm border border-line"
                            style="background: {result.bg}"
                            aria-hidden="true"
                          ></span>
                          <bdi class="tabular-nums text-ink-soft">{`${result.fg} / ${result.bg}`}</bdi>
                        </span>
                      {/if}
                    </td>
                    <td class="px-3 py-1.5 text-end tabular-nums">
                      {#if result.ratio !== null}<bdi>{`${result.ratio.toFixed(2)}:1`}</bdi>{/if}
                    </td>
                    <td class="px-3 py-1.5 text-end tabular-nums">
                      {#if result.required !== null}<bdi>{`${result.required}:1`}</bdi>{:else}<span>different</span
                        >{/if}
                    </td>
                    <td class="px-3 py-1.5">
                      <span
                        class="inline-flex items-center gap-1 {result.pass ? 'text-success-text' : 'text-danger-text'}"
                      >
                        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          {#if result.pass}
                            <path
                              d="m5 12 4.5 4.5L19 7"
                              stroke="currentColor"
                              stroke-width="2"
                              stroke-linecap="round"
                            />
                          {:else}
                            <path
                              d="m6 6 12 12M18 6 6 18"
                              stroke="currentColor"
                              stroke-width="2"
                              stroke-linecap="round"
                            />
                          {/if}
                        </svg>
                        {result.pass ? 'Pass' : 'Fail'}
                      </span>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else}
          <p class="mt-3 text-xs text-ink-soft">Every check passes in light and dark.</p>
        {/if}
      </div>

      <div class="space-y-3">
        <div class="flex flex-wrap items-end gap-3">
          <div class="w-56">
            <TextField label="Theme name" bind:value={name} error={nameError} size="sm" />
          </div>
          <Button size="sm" on:click={copyCss} disabled={!exportCss}>Copy CSS</Button>
          <Button size="sm" variant="secondary" on:click={fix} disabled={!canFix}>Fix contrast</Button>
          <Button size="sm" variant="quiet" on:click={() => load(base)}>Reset</Button>
          <Button size="sm" variant="quiet" aria-expanded={showCss} on:click={() => (showCss = !showCss)}>
            {showCss ? 'Hide CSS' : 'Show CSS'}
          </Button>
        </div>
        <p class="text-xs text-ink-faint" aria-live="polite">
          {#if report.pass || report.invalid.length}
            Fix contrast moves the ink ramp, keeping its hue, until the text rules pass. Two signals of the same colour
            are left for you.
          {:else if canFix}
            {`Fix contrast would leave ${fixedFailures} failing ${fixedFailures === 1 ? 'check' : 'checks'} instead of ${report.failures}.`}
          {:else}
            Fix contrast cannot improve these colours: no shade of the inks clears the page, the card and the pressed
            surface together. Bring those surfaces closer in lightness, or change the signals.
          {/if}
        </p>
        {#if statusFails}
          <Notice tone="warning" title="Status words fail">
            No shade of one or more signals reads at 4.5:1 on the page, the card and the pressed surface together, so
            the CSS writes the closest it can. Bring the surfaces closer in lightness.
          </Notice>
        {/if}
        {#if showCss && exportCss}
          <CodeBlock code={exportCss} language="css" filename={`${name}.css`} maxHeight="20rem" />
        {/if}
      </div>
    </div>
  </div>
</section>
