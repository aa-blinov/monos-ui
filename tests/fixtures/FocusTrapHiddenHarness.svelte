<script>
  import FocusTrap from '../../src/components/FocusTrap.svelte';
</script>

<button>Before</button>
<FocusTrap>
  <button hidden>Hidden</button>
  <button style="display:none">Also hidden</button>
</FocusTrap>
