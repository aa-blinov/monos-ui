<script>
  import Drawer from '../../src/components/Drawer.svelte';
  import Modal from '../../src/components/Modal.svelte';

  export let drawer = false;
  export let modal = false;
</script>

<Drawer bind:open={drawer} title="Drawer">Drawer body</Drawer>
<Modal bind:open={modal} title="Modal">Modal body</Modal>
