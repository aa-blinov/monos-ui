<script>
  import { Avatar, Badge, Chip, FilterChip, Icon, Kbd } from '../../src/index.js';
  let chosen = 'design';
</script>

<section id="marks" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Chips, badges and keys</h2>
  <div class="mt-4 flex flex-wrap items-center gap-3">
    <Chip>#design</Chip>
    <Chip>#paper</Chip>
    <Chip tone="accent">#accent</Chip>
    <Chip removable>#remove me</Chip>
    <FilterChip
      active={chosen === 'design'}
      on:click={() => {
        chosen = chosen === 'design' ? '' : 'design';
      }}>#design</FilterChip
    >
    <FilterChip
      active={chosen === 'paper'}
      on:click={() => {
        chosen = chosen === 'paper' ? '' : 'paper';
      }}>#paper</FilterChip
    >
    <Badge>Draft</Badge>
    <Badge tone="accent" dot>Agent</Badge>
    <Badge tone="danger">Conflict</Badge>
    <Badge tone="success">Synced</Badge>
    <Badge tone="warning">Pending</Badge>
  </div>
  <div class="mt-6 flex flex-wrap items-center gap-4">
    <Avatar name="Ada Lovelace" size="lg" status="online" />
    <Avatar name="Grace Hopper" size="md" />
    <Avatar name="Alan Turing" size="sm" status="away" />
    <Avatar name="Katherine Johnson" size="xl" />
  </div>
  <div class="mt-6 flex flex-wrap items-center gap-4 text-ink-soft">
    <Icon name="deck" size={40} />
    <Icon name="feed" size={24} />
    <Icon name="grid" size={24} />
    <Icon name="bookmark" size={24} />
    <Icon name="folder" size={24} />
    <Icon name="user" size={24} />
    <Icon name="search" size={20} />
    <Icon name="share" size={20} />
    <Icon name="check" size={20} class="text-success-text" />
  </div>
  <p class="mt-6 text-sm text-ink-soft">Open the palette with <Kbd>⌘</Kbd> <Kbd>K</Kbd></p>
</section>
