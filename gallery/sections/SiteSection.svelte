<script>
  import { AnnouncementBar, Button, CookieConsent, NavigationMenu, SiteFooter } from '../../src/index.js';

  const navItems = [
    {
      label: 'Product',
      columns: [
        {
          heading: 'Write',
          links: [
            { label: 'Notes', href: '#site', description: 'Plain text that stays fast at ten thousand pages.' },
            { label: 'Boards', href: '#site-boards', description: 'Cards in columns for work in motion.' },
          ],
        },
        {
          heading: 'Share',
          links: [
            { label: 'Spaces', href: '#site-spaces', description: 'A shared shelf for a team or a family.' },
            { label: 'Publishing', href: '#site-publish', description: 'Turn a note into a page with one switch.' },
          ],
        },
        {
          heading: 'Connect',
          links: [
            { label: 'Import', href: '#site-import', description: 'Bring notes from files and other apps.' },
            { label: 'API', href: '#site-api', description: 'Read and write notes from your own tools.' },
          ],
        },
      ],
      featured: true,
    },
    {
      label: 'Resources',
      children: [
        { label: 'Guides', href: '#site-guides', description: 'Short walks through common setups.' },
        { label: 'Changelog', href: '#site-changelog' },
        { label: 'Status', href: '#site-status' },
      ],
    },
    { label: 'Pricing', href: '#site-pricing' },
    { label: 'Blog', href: '#site-blog' },
  ];

  const footerColumns = [
    {
      heading: 'Product',
      links: [
        { label: 'Notes', href: '#site' },
        { label: 'Boards', href: '#site' },
        { label: 'Pricing', href: '#site' },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'About', href: '#site' },
        { label: 'Careers', href: '#site' },
        { label: 'Press', href: '#site' },
      ],
    },
    {
      heading: 'Help',
      links: [
        { label: 'Guides', href: '#site' },
        { label: 'Contact', href: '#site' },
        { label: 'Status', href: '#site' },
      ],
    },
  ];

  const legalLinks = [
    { label: 'Privacy', href: '#site' },
    { label: 'Terms', href: '#site' },
    { label: 'Cookies', href: '#site' },
  ];

  let barVisible = true;
  let consent;
  let consentOpen = true;
  let consentChoice = '';
</script>

<section id="site" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Site chrome</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    The frame of a public site: navigation with dropdowns and a mega-menu that folds into a drawer on a phone, a footer
    of link columns, an announcement bar and a cookie banner where refusing is as easy as agreeing.
  </p>

  <h3 class="mt-6 text-sm font-bold">Header</h3>
  <div class="mt-3 rounded-ui border border-line">
    {#if barVisible}
      <AnnouncementBar
        message="Boards now sync offline."
        href="#site"
        linkLabel="Read the post"
        tone="accent"
        dismissible
        bind:visible={barVisible}
        class="rounded-t-ui"
      />
    {:else}
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-2 text-xs text-ink-soft">
        <span>The announcement is dismissed.</span>
        <Button variant="text" size="sm" on:click={() => (barVisible = true)}>Show it again</Button>
      </div>
    {/if}
    <div class="px-4 py-3">
      <NavigationMenu items={navItems} current="#site" label="Site">
        <a slot="logo" href="#site" class="text-sm font-bold tracking-tight text-ink">Monos</a>
        <svelte:fragment slot="featured">
          <div class="h-full rounded-ui bg-surface p-4">
            <p class="text-xs uppercase tracking-widest text-ink-faint">New</p>
            <p class="mt-2 text-sm font-bold text-ink">Offline boards</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-soft">Move cards on a plane; they sync when you land.</p>
          </div>
        </svelte:fragment>
        <svelte:fragment slot="actions">
          <Button variant="text" size="sm" class="max-sm:hidden">Sign in</Button>
          <Button size="sm">Start free</Button>
        </svelte:fragment>
      </NavigationMenu>
    </div>
    <div class="flex h-40 items-center justify-center border-t border-line text-xs text-ink-faint">Page content</div>
  </div>
  <p class="mt-2 text-xs text-ink-faint">
    Tab and the arrows move along the top; Down opens a group, Escape closes it. Narrow the window to see the drawer.
  </p>

  <h3 class="mt-8 text-sm font-bold">Footer</h3>
  <div class="mt-3 rounded-ui border border-line px-6">
    <SiteFooter columns={footerColumns} {legalLinks} legal="© 2026 Monos. Made with care.">
      <div slot="brand" class="max-w-xs">
        <p class="text-sm font-bold tracking-tight text-ink">Monos</p>
        <p class="mt-2 text-xs leading-relaxed text-ink-soft">
          Notes, boards and pages for people who like their tools quiet.
        </p>
      </div>
    </SiteFooter>
  </div>

  <h3 class="mt-8 text-sm font-bold">Cookie consent</h3>
  <p class="mt-1 text-xs text-ink-soft">
    Shown in place here; on a site it sits at the foot of the window and never takes focus on load.
  </p>
  <div class="mt-3 rounded-ui border border-dashed border-line p-3">
    <CookieConsent
      bind:this={consent}
      bind:open={consentOpen}
      fixed={false}
      on:change={(event) =>
        (consentChoice = `${event.detail.method}: ${Object.entries(event.detail.choices)
          .filter(([, on]) => on)
          .map(([id]) => id)
          .join(', ')}`)}
    />
    {#if !consentOpen}
      <div class="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
        <span aria-live="polite">Saved, {consentChoice}.</span>
        <Button variant="text" size="sm" on:click={() => consent.openSettings()}>Cookie settings</Button>
        <Button variant="text" size="sm" on:click={() => (consentOpen = true)}>Show the banner again</Button>
      </div>
    {/if}
  </div>
</section>
