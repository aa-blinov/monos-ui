<script>
  /**
   * Every number in a chart as a table, visually hidden. A screen reader can
   * walk it by row and column, which a picture cannot offer, and a person who
   * copies the page gets the data.
   */
  export let caption = '';
  export let heading = '';
  export let columns = [];
  export let rows = [];
</script>

<!-- A table sizes itself to its content and ignores a 1px width, so the hiding
     sits on a wrapper. -->
<div class="sr-only">
  <table>
    {#if caption}<caption>{caption}</caption>{/if}
    <thead>
      <tr>
        <!-- An empty header cell is announced as a header with no name; without a
             heading the corner is a plain cell. -->
        {#if heading}<th scope="col">{heading}</th>{:else}<td></td>{/if}
        {#each columns as column, index (index)}
          <th scope="col">{column}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row, index (index)}
        <tr>
          <th scope="row">{row.label}</th>
          {#each row.cells as cell, cellIndex (cellIndex)}
            <td>{cell}</td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
