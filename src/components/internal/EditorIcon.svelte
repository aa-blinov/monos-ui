<script>
  /**
   * The marks on the editors' toolbar buttons, drawn here so the kit needs no
   * icon library. Decorative: every button carries its name in words.
   *
   * name: bold | italic | code | link | heading | h2 | h3 | bullet | numbered | quote | codeblock
   */
  export let name = 'bold';
</script>

<svg
  class="h-4 w-4"
  viewBox="0 0 16 16"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'bold'}
    <path d="M4.5 3h4.25a2.5 2.5 0 0 1 0 5H4.5zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" stroke-width="1.8" />
  {:else if name === 'italic'}
    <path d="M10 3H6.5M9.5 13H6M9 3 7 13" />
  {:else if name === 'code'}
    <path d="m5.5 4.5-3 3.5 3 3.5M10.5 4.5l3 3.5-3 3.5" />
  {:else if name === 'link'}
    <path d="M7 9a2.75 2.75 0 0 0 4 .2l2-2a2.8 2.8 0 0 0-4-4l-.9.9" />
    <path d="M9 7a2.75 2.75 0 0 0-4-.2l-2 2a2.8 2.8 0 0 0 4 4l.9-.9" />
  {:else if name === 'heading'}
    <path d="M4 3v10M12 3v10M4 8h8" />
  {:else if name === 'h2'}
    <path d="M2.5 4v8M7.5 4v8M2.5 8h5" />
    <path d="M10 6.2a1.6 1.6 0 0 1 3 .6c0 1.4-3 2.6-3 5.2h3.2" stroke-width="1.3" />
  {:else if name === 'h3'}
    <path d="M2.5 4v8M7.5 4v8M2.5 8h5" />
    <path d="M10 5h3l-1.7 2.4a1.7 1.7 0 1 1-1.3 3" stroke-width="1.3" />
  {:else if name === 'bullet'}
    <path d="M6.5 4h7M6.5 8h7M6.5 12h7" />
    <circle cx="3" cy="4" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="3" cy="8" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="3" cy="12" r="0.9" fill="currentColor" stroke="none" />
  {:else if name === 'numbered'}
    <path d="M6.5 4h7M6.5 8h7M6.5 12h7" />
    <path d="M2.5 3.2 3.4 2.8v2.7M2.5 7.4a.9.9 0 0 1 1.7.4c0 .6-1.7 1-1.7 1.9h1.8" stroke-width="1.1" />
    <path d="M2.6 11h1.6l-.9 1a.8.8 0 1 1-.7 1.2" stroke-width="1.1" />
  {:else if name === 'quote'}
    <path d="M3 4v8M6.5 5h7M6.5 8h7M6.5 11h4.5" />
  {:else if name === 'codeblock'}
    <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
    <path d="m6 6.5-1.75 1.5L6 9.5M10 6.5l1.75 1.5L10 9.5" />
  {/if}
</svg>
