<script>
  import { locale } from '../locale.js';
  import {
    BottomNav,
    BottomSheet,
    Button,
    CollapsingHeader,
    Fab,
    ListRow,
    PullToRefresh,
    SegmentedControl,
    SwipeDeck,
    SwipeRow,
    TopBar,
  } from '../../src/index.js';

  let tab = 'notes';
  let phone = 'iphone';
  let sheetOpen = false;
  let sort = 'Recent';

  const tabs = [
    { id: 'notes', label: 'Notes' },
    { id: 'search', label: 'Search', badge: 2 },
    { id: 'tags', label: 'Tags' },
    { id: 'more', label: 'More' },
  ];

  const icons = {
    notes: 'M7 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 5h6m-6 4h6',
    search: 'm20 20-4.2-4.2M16 10.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z',
    tags: 'M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8-8-8zm4-5.5h.01',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
  };

  const sorts = ['Recent', 'Title', 'Folder'];

  // Swipe, pull and the collapsing title share one list of notes.
  let inbox = [
    { id: 'standup', title: 'Standup notes', description: 'Work, 9:30' },
    { id: 'groceries', title: 'Groceries', description: 'Home, yesterday' },
    { id: 'books', title: 'Books to read', description: 'Personal, Monday' },
    { id: 'ideas', title: 'Ideas for the garden', description: 'Home, last week' },
    { id: 'taxes', title: 'Taxes 2025', description: 'Finance, last month' },
    { id: 'trip', title: 'Trip to Porto', description: 'Travel, March' },
    { id: 'recipes', title: 'Recipes', description: 'Home, February' },
    { id: 'gifts', title: 'Gift ideas', description: 'Personal, January' },
  ];
  let pinned = [];
  let swipeNote = 'Swipe a row, or use its More actions button.';
  let headerBox;
  let refreshing = false;
  let pullBox;
  let refreshedAt = 'never';

  let deckBox;
  const initialDeckCards = [
    { id: 'd1', title: 'Letter from Porto', body: 'The train arrives at noon.' },
    { id: 'd2', title: 'Books to read', body: 'Two novels and the atlas.' },
    { id: 'd3', title: 'Gift ideas', body: 'For the garden, for the desk.' },
  ];
  let deckCards = [...initialDeckCards];
  let deckNote = 'Drag the top card sideways, or use its buttons.';

  function onDeckAction(event) {
    const { direction, item } = event.detail;
    deckCards = deckCards.filter((card) => card.id !== item.id);
    deckNote = `${direction === 'right' ? 'Kept' : 'Passed'} "${item.title}".`;
  }

  function resetDeck() {
    deckCards = [...initialDeckCards];
    deckNote = 'Deck reset.';
  }

  const startActions = [{ value: 'pin', label: 'Pin', tone: 'accent' }];
  const endActions = [
    { value: 'delete', label: 'Delete', tone: 'danger' },
    { value: 'archive', label: 'Archive' },
  ];

  function onSwipeAction(note, { value }) {
    if (value === 'pin') {
      pinned = pinned.includes(note.id) ? pinned.filter((id) => id !== note.id) : [...pinned, note.id];
      swipeNote = `${pinned.includes(note.id) ? 'Pinned' : 'Unpinned'} "${note.title}".`;
    } else {
      inbox = inbox.filter((item) => item.id !== note.id);
      swipeNote = `${value === 'delete' ? 'Deleted' : 'Archived'} "${note.title}".`;
    }
  }

  function reload() {
    // A pretend request, so the spinner is seen for a moment.
    return new Promise((resolve) =>
      setTimeout(() => {
        refreshedAt = new Date().toLocaleTimeString($locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        resolve();
      }, 900),
    );
  }
</script>

<section id="mobile" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Mobile parts</h2>
  <p class="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
    Five components for a phone app: a top bar, a tab bar, a bottom sheet, a touch row and a floating action. They pad
    themselves with the safe-area insets, keep every target at 44px and use the same tokens as the rest of the kit.
  </p>

  <div class="mt-6 grid gap-8 md:grid-cols-2">
    <div class="flex min-w-0 flex-col items-center gap-4">
      <SegmentedControl
        label="Platform"
        size="sm"
        bind:value={phone}
        options={[
          { value: 'iphone', label: 'iPhone' },
          { value: 'android', label: 'Android' },
        ]}
      />
      <div
        data-profile={phone}
        class="relative flex h-[34rem] w-[19rem] max-w-full flex-col overflow-hidden rounded-[1.75rem] border-2 border-line-strong bg-canvas shadow-lift"
        data-testid="phone-frame"
      >
        <TopBar
          sticky={false}
          title={tab === 'notes' ? 'Notes' : tab === 'search' ? 'Search' : tab === 'tags' ? 'Tags' : 'More'}
          subtitle="5 notes"
          back={tab !== 'notes'}
          on:back={() => {
            tab = 'notes';
          }}
        >
          <svelte:fragment slot="actions">
            <Button variant="quiet" size="sm" on:click={() => (sheetOpen = true)}>{sort}</Button>
          </svelte:fragment>
        </TopBar>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <div class="divide-y divide-line">
            <ListRow title="Meeting notes" description="Work, yesterday" navigates />
            <ListRow title="Reading list" description="Personal, 3 days ago" value="12" navigates />
            <ListRow title="Trip to Almaty" description="Travel, last week" navigates />
            <ListRow title="Recipes" description="Home, last month" navigates />
            <ListRow title="Empty the trash" danger />
          </div>
        </div>

        <Fab fixed={false} lift label="New" />

        <BottomNav fixed={false} items={tabs} bind:value={tab} label="Phone demo">
          <svelte:fragment slot="icon" let:item let:active>
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d={icons[item.id]}
                stroke="currentColor"
                stroke-width={active ? 2 : 1.6}
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </svelte:fragment>
        </BottomNav>

        <BottomSheet
          fixed={false}
          bind:open={sheetOpen}
          title="Sort notes"
          description="The board keeps the order you pick."
        >
          <div class="-mx-5 divide-y divide-line border-y border-line">
            {#each sorts as option}
              <ListRow
                title={option}
                on:click={() => {
                  sort = option;
                  sheetOpen = false;
                }}
              >
                <svelte:fragment slot="trailing">
                  {#if sort === option}
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <polyline
                        points="20 6 9 17 4 12"
                        stroke="currentColor"
                        stroke-width="1.7"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  {/if}
                </svelte:fragment>
              </ListRow>
            {/each}
          </div>
        </BottomSheet>
      </div>
    </div>

    <div class="min-w-0 space-y-6">
      <div>
        <p class="mb-3 text-whisper uppercase tracking-widest text-ink-faint">BottomSheet</p>
        <Button variant="secondary" on:click={() => (sheetOpen = true)}>Sort by: {sort}</Button>
        <p class="mt-3 text-xs leading-relaxed text-ink-faint">
          Tap the backdrop, press Escape or drag the handle down to close it.
        </p>
      </div>
      <div>
        <p class="mb-3 text-whisper uppercase tracking-widest text-ink-faint">ListRow</p>
        <div class="divide-y divide-line border-y border-line">
          <ListRow title="Theme" value="Gruvbox" href="#mobile" navigates />
          <ListRow title="Text size" description="Follows the system" navigates />
          <ListRow title="Sign out" danger />
          <ListRow title="Locked" disabled />
        </div>
      </div>
    </div>
  </div>

  <h2 class="mt-12 text-sm font-bold">Swipe, pull and a collapsing title</h2>
  <p class="mt-1 max-w-xl text-xs leading-relaxed text-ink-soft">
    Drag a row sideways to uncover its actions; a long drag runs the outer one. Every action is also in the row's More
    actions menu. The title gives way to a compact bar as the list scrolls. With a finger, pull the second list down to
    refresh it, or use its button.
  </p>
  <div class="mt-6 grid gap-8 md:grid-cols-2">
    <div class="flex min-w-0 flex-col items-center gap-3">
      <!-- The frame clips and the box inside scrolls: a scroll box with rounded corners
           draws its scrollbar square across the corner. -->
      <div
        class="h-[30rem] w-[19rem] max-w-full overflow-hidden rounded-[1.75rem] border-2 border-line-strong bg-canvas shadow-lift"
      >
        <div bind:this={headerBox} class="relative h-full overflow-y-auto">
          <CollapsingHeader title="Inbox" subtitle="{inbox.length} notes" back scrollTarget={headerBox} />
          <div class="divide-y divide-line border-y border-line">
            {#each inbox as note (note.id)}
              <SwipeRow
                {startActions}
                {endActions}
                moreLabel="More actions for {note.title}"
                on:action={(event) => onSwipeAction(note, event.detail)}
              >
                <ListRow title={note.title} description={note.description}>
                  <svelte:fragment slot="trailing">
                    {#if pinned.includes(note.id)}
                      <span class="text-whisper uppercase tracking-widest text-accent-text">Pinned</span>
                    {/if}
                  </svelte:fragment>
                </ListRow>
              </SwipeRow>
            {/each}
          </div>
        </div>
      </div>
      <p class="text-xs text-ink-faint" aria-live="polite">{swipeNote}</p>
    </div>
    <div class="flex min-w-0 flex-col items-center gap-3">
      <PullToRefresh
        label="Notes to refresh"
        height="30rem"
        bind:this={pullBox}
        bind:refreshing
        onRefresh={reload}
        class="w-[19rem] max-w-full overflow-hidden rounded-[1.75rem] border-2 border-line-strong bg-canvas shadow-lift"
      >
        <div class="divide-y divide-line">
          {#each inbox as note (note.id)}
            <ListRow title={note.title} description={note.description} navigates />
          {/each}
        </div>
      </PullToRefresh>
      <Button variant="secondary" size="sm" disabled={refreshing} on:click={() => pullBox.refresh()}
        >{refreshing ? 'Refreshing' : 'Refresh'}</Button
      >
      <p class="text-xs text-ink-faint">Last refreshed: {refreshedAt}</p>
    </div>
  </div>

  <h2 class="mt-12 text-sm font-bold">A deck of cards</h2>
  <p class="mt-1 max-w-xl text-xs leading-relaxed text-ink-soft">
    Pull the top card sideways; past the threshold it flies off and the next one rises to meet it. The buttons under the
    deck fly it the same way.
  </p>
  <div class="mt-6 flex flex-col items-center gap-3">
    <div
      class="flex h-[24rem] w-[19rem] max-w-full flex-col overflow-hidden rounded-[1.75rem] border-2 border-line-strong bg-canvas p-3 shadow-lift"
    >
      {#if deckCards.length}
        <SwipeDeck
          bind:this={deckBox}
          items={deckCards}
          label="Card deck"
          class="h-full w-full"
          on:action={onDeckAction}
        >
          <svelte:fragment slot="card" let:item let:offset let:front>
            <div class="flex h-full flex-col rounded-ui border border-line bg-surface p-4 shadow-lift">
              <p class="font-bold text-ink">{item.title}</p>
              <p class="mt-2 text-sm leading-relaxed text-ink-soft">{item.body}</p>
              {#if front && Math.abs(offset) > 8}
                <p class="mt-auto text-whisper uppercase tracking-widest text-ink-faint" aria-hidden="true">
                  {offset > 0 ? 'Keep' : 'Pass'}
                </p>
              {/if}
            </div>
          </svelte:fragment>
        </SwipeDeck>
      {:else}
        <div class="m-auto flex flex-col items-center gap-3 text-center">
          <p class="text-sm text-ink-soft">The deck is empty.</p>
          <Button variant="secondary" size="sm" on:click={resetDeck}>Reset</Button>
        </div>
      {/if}
    </div>
    <div class="flex gap-3">
      <Button variant="secondary" size="sm" disabled={!deckCards.length} on:click={() => deckBox?.act('left')}
        >Pass</Button
      >
      <Button variant="secondary" size="sm" disabled={!deckCards.length} on:click={() => deckBox?.act('right')}
        >Keep</Button
      >
    </div>
    <p class="text-xs text-ink-faint" aria-live="polite">{deckNote}</p>
  </div>
</section>
