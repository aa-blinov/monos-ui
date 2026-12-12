<script>
  import ListRow from '../../src/components/ListRow.svelte';

  export let title = 'Row';
</script>

<ListRow {title} on:click>
  <svelte:fragment slot="icon">
    <svg class="h-8 w-8" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /></svg>
  </svelte:fragment>
  <svelte:fragment slot="below">
    <span class="below-mark">Under the text</span>
  </svelte:fragment>
</ListRow>
