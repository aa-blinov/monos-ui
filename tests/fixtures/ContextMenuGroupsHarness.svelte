<script>
  import ContextMenu from '../../src/components/ContextMenu.svelte';

  const items = [
    { value: 'open', label: 'Open' },
    { value: 'share', label: 'Share', disabled: true },
    { value: 'move', label: 'Move to', items: [{ value: 'work', label: 'Work' }] },
    { heading: 'Colour' },
    { value: 'red', label: 'Urgent' },
    { value: 'green', label: 'Done' },
  ];
</script>

<ContextMenu {items} label="Actions">
  <div data-testid="area">Area</div>
</ContextMenu>
