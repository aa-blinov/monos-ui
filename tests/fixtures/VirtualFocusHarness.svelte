<script>
  import VirtualList from '../../src/components/VirtualList.svelte';

  export let items = [];
  let list;

  // Scrolls the viewport the way a person would, then lets the list react.
  export function scrollTo(index) {
    list.scrollToIndex(index, 'start');
  }
</script>

<VirtualList bind:this={list} {items} itemHeight={30} height={300} label="Notes" let:item>
  <button type="button">{item.title}</button>
</VirtualList>
