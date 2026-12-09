<script>
  import CommandPalette from '../../src/components/CommandPalette.svelte';
  import Modal from '../../src/components/Modal.svelte';

  export let palette = false;
  export let modal = false;

  const items = [{ value: 'new', label: 'New note' }];
</script>

<Modal bind:open={modal} title="Underlying">Modal body</Modal>
<CommandPalette bind:open={palette} {items}>
  <button slot="footer" type="button">Footer action</button>
</CommandPalette>
