<script>
  import { MoreHorizontal, Plus, Settings, Star, Trash2 } from 'lucide-svelte';
  import { Button, IconButton, Tooltip } from '../../src/index.js';
</script>

<section id="buttons" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Buttons</h2>
  <p class="mt-1 text-xs text-ink-soft">One filled main action, a framed second one, and words for the rest.</p>
  <div class="mt-4 flex flex-wrap items-center gap-3">
    <Button>Save</Button>
    <Button variant="secondary">Cancel</Button>
    <Button variant="text">Edit</Button>
    <Button variant="quiet">More options</Button>
    <Button variant="danger">Delete</Button>
  </div>
  <p class="mt-5 text-whisper uppercase tracking-widest text-ink-faint">States and sizes</p>
  <div class="mt-2 flex flex-wrap items-center gap-3">
    <Button loading>Working</Button>
    <Button disabled>Disabled</Button>
    <Button variant="secondary" size="sm">Small</Button>
    <Button variant="secondary" size="lg">Large</Button>
  </div>
  <p class="mt-5 text-whisper uppercase tracking-widest text-ink-faint">Links drawn as buttons</p>
  <div class="mt-2 flex flex-wrap items-center gap-3">
    <Button href="https://github.com/aa-blinov/monos-ui/blob/main/docs/components.md" target="_blank"
      >Read the docs</Button
    >
    <Button variant="secondary" href="https://github.com/aa-blinov/monos-ui" target="_blank">Source</Button>
    <Button variant="secondary" href="#buttons" disabled>Not yet</Button>
    <IconButton label="Settings" href="#buttons" variant="ghost">
      <Settings class="h-4 w-4" strokeWidth="1.7" />
    </IconButton>
  </div>
  <div class="mt-4 flex flex-wrap items-center gap-3">
    <IconButton label="Add" tooltipText="New note">
      <Plus class="h-4 w-4" strokeWidth="1.7" />
    </IconButton>
    <IconButton label="Favorites" variant="ghost">
      <Star class="h-4 w-4" strokeWidth="1.7" />
    </IconButton>
    <IconButton label="Delete" variant="ghost">
      <Trash2 class="h-4 w-4" strokeWidth="1.7" />
    </IconButton>
    <IconButton label="Drag" size="sm" variant="ghost">
      <MoreHorizontal class="h-3.5 w-3.5" strokeWidth="1.7" />
    </IconButton>
    <Tooltip text="A hint on any element">
      <span class="rounded-ui border border-dashed border-line px-3 py-2 text-xs text-ink-soft">Hover me</span>
    </Tooltip>
  </div>
</section>
