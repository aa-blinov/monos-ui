<script>
  // Renders any component inside a container with a reading direction.
  export let component;
  export let props = {};
  export let dir = 'rtl';
</script>

<div {dir}>
  <svelte:component this={component} {...props} />
</div>
