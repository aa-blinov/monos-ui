<script>
  import Tabs from '../../src/components/Tabs.svelte';
</script>

<Tabs
  items={[
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ]}
  value="a"
  label="Views"
>
  <p slot="panel">Panel</p>
</Tabs>
