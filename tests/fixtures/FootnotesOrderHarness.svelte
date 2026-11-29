<script>
  // Note A, then note B, then A again; the first A can be hidden.
  import FootnoteRef from '../../src/components/FootnoteRef.svelte';
  import Footnotes from '../../src/components/Footnotes.svelte';

  export let showFirst = true;
</script>

<Footnotes notes={{ a: 'Note A.', b: 'Note B.' }}>
  {#if showFirst}
    <p>First mention<FootnoteRef id="a" />.</p>
  {/if}
  <p>Another point<FootnoteRef id="b" />.</p>
  <p>Back to the first<FootnoteRef id="a" />.</p>
</Footnotes>
