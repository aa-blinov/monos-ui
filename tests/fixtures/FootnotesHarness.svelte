<script>
  // A short text with a shared note, an inline note that can be removed, and a third note.
  import FootnoteRef from '../../src/components/FootnoteRef.svelte';
  import Footnotes from '../../src/components/Footnotes.svelte';

  export let showRain = true;
  export let preview = false;
</script>

<Footnotes notes={{ survey: 'The 1970 survey, page 12.' }} {preview}>
  <p>Most beds were dug by hand<FootnoteRef id="survey" />.</p>
  {#if showRain}
    <p>Rain came late<FootnoteRef note="Records start in 1950." />.</p>
  {/if}
  <p>The survey was repeated<FootnoteRef id="survey" />.</p>
  <p>A last remark<FootnoteRef note="Found on a fence post." />.</p>
</Footnotes>
