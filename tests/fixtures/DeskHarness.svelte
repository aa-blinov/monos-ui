<script>
  import ContextMenu from '../../src/components/ContextMenu.svelte';
  import SplitPane from '../../src/components/SplitPane.svelte';
  import Toolbar from '../../src/components/Toolbar.svelte';

  export let size = 30;
  export let picked = '';

  const items = [
    { value: 'rename', label: 'Rename' },
    { value: 'move', label: 'Move to', items: [{ value: 'move:work', label: 'Work' }] },
    { separator: true },
    { value: 'delete', label: 'Delete', danger: true },
  ];
</script>

<ContextMenu {items} label="Card actions" on:select={(event) => (picked = event.detail.value)}>
  <div data-testid="card">A card</div>
</ContextMenu>

<Toolbar label="Format">
  <button type="button">One</button>
  <button type="button">Two</button>
  <button type="button">Three</button>
</Toolbar>

<SplitPane bind:size min={20} max={80} collapsible label="Sidebar">
  <div slot="start">Left</div>
  <div slot="end">Right</div>
</SplitPane>

<p data-testid="size">{size}</p>
<p data-testid="picked">{picked}</p>
