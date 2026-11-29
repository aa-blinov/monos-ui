<script>
  import { FileText } from 'lucide-svelte';
  import { Button, CommandPalette, ContextMenu, Kbd, toast } from '../../src/index.js';
  import { commands, noteMenu } from '../demo-data.js';

  let paletteOpen = false;
  let lastCommand = '';
  let lastAction = '';
  let menuTarget = '';
  let pinned = new Set(['Roadmap']);

  const cards = ['Roadmap', 'Standup notes', 'Rye bread', 'Garden'];
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  $: cardMenu = noteMenu.map((item) => (item.value === 'pin' ? { ...item, checked: pinned.has(menuTarget) } : item));

  function onAction(event) {
    const item = event.detail;
    lastAction = `${item.label} → ${menuTarget}`;
    if (item.value === 'pin') {
      pinned.has(menuTarget) ? pinned.delete(menuTarget) : pinned.add(menuTarget);
      pinned = pinned;
    }
    if (item.value === 'delete') toast({ title: 'Moved to trash', description: menuTarget, tone: 'success' });
  }
</script>

<section id="command" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Command palette and context menu</h2>
  <p class="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
    The palette opens from anywhere with <Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd>
    <Kbd>K</Kbd>. It matches loosely, so
    <span class="text-ink">tgsb</span> still finds Toggle sidebar. The context menu opens on a right click, a long press
    or <Kbd>Shift</Kbd>
    <Kbd>F10</Kbd>, and its submenus open to the side.
  </p>

  <div class="mt-5 flex flex-wrap items-center gap-4">
    <Button variant="secondary" on:click={() => (paletteOpen = true)}>
      Open the palette
      <span dir="ltr" class="ms-1 inline-flex gap-1"><Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd><Kbd>K</Kbd></span>
    </Button>
    {#if lastCommand}
      <span class="text-xs text-ink-faint">Ran: <span class="text-ink-soft">{lastCommand}</span></span>
    {/if}
  </div>

  <CommandPalette bind:open={paletteOpen} items={commands} on:select={(event) => (lastCommand = event.detail.label)}>
    <div slot="footer" class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span class="inline-flex items-center gap-1"><Kbd>{'↑'}</Kbd><Kbd>{'↓'}</Kbd> move</span>
      <span class="inline-flex items-center gap-1"><Kbd>{'↵'}</Kbd> run</span>
      <span class="inline-flex items-center gap-1"><Kbd>Esc</Kbd> close</span>
    </div>
  </CommandPalette>

  <p class="mt-8 text-whisper uppercase tracking-widest text-ink-faint">Right-click or long-press a card</p>
  <div class="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {#each cards as card}
      <ContextMenu items={cardMenu} label="Note actions" on:open={() => (menuTarget = card)} on:select={onAction}>
        <div
          tabindex="0"
          role="button"
          aria-label="{card}, press Shift F10 for actions"
          class="flex h-24 flex-col justify-between rounded-ui border border-line bg-surface p-3 outline-none transition-colors duration-fast hover:border-line-strong focus-visible:border-ink-soft"
        >
          <span class="flex items-center gap-2 text-sm text-ink">
            <FileText size={14} strokeWidth="1.7" class="text-ink-muted" />
            {card}
          </span>
          <span class="text-whisper uppercase tracking-widest text-ink-faint">
            {pinned.has(card) ? 'Pinned' : 'Note'}
          </span>
        </div>
      </ContextMenu>
    {/each}
  </div>
  {#if lastAction}
    <p class="mt-3 text-xs text-ink-faint">Last action: <span class="text-ink-soft">{lastAction}</span></p>
  {/if}
</section>
