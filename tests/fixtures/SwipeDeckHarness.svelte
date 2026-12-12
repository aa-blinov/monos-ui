<script>
  import { createEventDispatcher } from 'svelte';
  import SwipeDeck from '../../src/components/SwipeDeck.svelte';

  export let items = [];
  export let threshold = 92;
  export let flyMs = 220;

  const dispatch = createEventDispatcher();
  let deck;

  export function act(direction) {
    return deck?.act(direction);
  }
</script>

<SwipeDeck
  bind:this={deck}
  {items}
  {threshold}
  {flyMs}
  label="Deck"
  on:action={(event) => dispatch('action', event.detail)}
>
  <svelte:fragment slot="card" let:item let:offset let:front let:flying>
    <div class="card" data-front={front ? '1' : '0'} data-flying={flying ? '1' : '0'}>
      {item}<span class="off">{Math.round(offset)}</span>
    </div>
  </svelte:fragment>
</SwipeDeck>
