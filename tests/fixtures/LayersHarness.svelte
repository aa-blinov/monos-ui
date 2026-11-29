<script>
  import ContextMenu from '../../src/components/ContextMenu.svelte';
  import Drawer from '../../src/components/Drawer.svelte';
  import Menu from '../../src/components/Menu.svelte';
  import Modal from '../../src/components/Modal.svelte';
  import Popover from '../../src/components/Popover.svelte';
  import Select from '../../src/components/Select.svelte';

  export let scenario = 'select';
  export let drawerShown = true;
  export let chosen = '';

  let open = true;
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ];
</script>

{#if scenario === 'select'}
  <Modal bind:open title="Dialog">
    <Select label="Pick" {options} />
  </Modal>
{:else if scenario === 'menu'}
  <Modal bind:open title="Dialog">
    <Menu label="Actions" items={[{ value: 'x', label: 'Rename' }]} />
  </Modal>
{:else if scenario === 'trap'}
  <Modal bind:open title="Dialog">
    <button type="button">Real last</button>
    <button type="button" tabindex="-1">Roving</button>
  </Modal>
{:else if scenario === 'drawer'}
  <button type="button">Opener</button>
  {#if drawerShown}
    <Drawer open title="Panel">Body</Drawer>
  {/if}
{:else if scenario === 'popover'}
  <Popover label="Panel" open>
    <ContextMenu items={[{ value: 'rename', label: 'Rename' }]} on:select={(event) => (chosen = event.detail.value)}>
      <p>Right-click here</p>
    </ContextMenu>
  </Popover>
{/if}
<p data-testid="state">{open ? 'open' : 'closed'}</p>
<p data-testid="chosen">{chosen}</p>
