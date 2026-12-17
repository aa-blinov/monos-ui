<script>
  import { onDestroy, onMount } from 'svelte';
  import pkg from '../package.json';
  import {
    Button,
    SearchField,
    Select,
    SegmentedControl,
    Toaster,
    fontNames,
    fonts,
    themes,
    themeNames,
  } from '../src/index.js';
  import { navigationGroups } from './navigation.js';
  import AppShellSection from './sections/AppShellSection.svelte';
  import ArticleSection from './sections/ArticleSection.svelte';
  import AttachmentsSection from './sections/AttachmentsSection.svelte';
  import BoardSection from './sections/BoardSection.svelte';
  import ButtonsSection from './sections/ButtonsSection.svelte';
  import ChatSection from './sections/ChatSection.svelte';
  import ChartsSection from './sections/ChartsSection.svelte';
  import CollabSection from './sections/CollabSection.svelte';
  import CommandSection from './sections/CommandSection.svelte';
  import CommerceSection from './sections/CommerceSection.svelte';
  import DataSection from './sections/DataSection.svelte';
  import DatesSection from './sections/DatesSection.svelte';
  import EditorSection from './sections/EditorSection.svelte';
  import EditorsSection from './sections/EditorsSection.svelte';
  import EmptySection from './sections/EmptySection.svelte';
  import ExtrasSection from './sections/ExtrasSection.svelte';
  import FeedbackSection from './sections/FeedbackSection.svelte';
  import FieldsSection from './sections/FieldsSection.svelte';
  import FormsSection from './sections/FormsSection.svelte';
  import GroupHeading from './GroupHeading.svelte';
  import LandingSection from './sections/LandingSection.svelte';
  import LayoutSection from './sections/LayoutSection.svelte';
  import MarksSection from './sections/MarksSection.svelte';
  import MediaSection from './sections/MediaSection.svelte';
  import MobileSection from './sections/MobileSection.svelte';
  import MotionSection from './sections/MotionSection.svelte';
  import MindMapSection from './sections/MindMapSection.svelte';
  import SchedulingSection from './sections/SchedulingSection.svelte';
  import ShortcutsSection from './sections/ShortcutsSection.svelte';
  import SiteSection from './sections/SiteSection.svelte';
  import WritingSection from './sections/WritingSection.svelte';
  import ProfilesSection from './sections/ProfilesSection.svelte';
  import NavigationSection from './sections/NavigationSection.svelte';
  import NoticesSection from './sections/NoticesSection.svelte';
  import OverlaysSection from './sections/OverlaysSection.svelte';
  import PaletteSection from './sections/PaletteSection.svelte';
  import ThemeBuilderSection from './sections/ThemeBuilderSection.svelte';
  import StructureSection from './sections/StructureSection.svelte';
  import SurfacesSection from './sections/SurfacesSection.svelte';
  import TableSection from './sections/TableSection.svelte';
  import TreeSection from './sections/TreeSection.svelte';
  import WorkspaceSection from './sections/WorkspaceSection.svelte';
  import QuickStart from './sections/QuickStartSection.svelte';
  import TypeSection from './sections/TypeSection.svelte';
  import UtilitiesSection from './sections/UtilitiesSection.svelte';

  import { locale, locales } from './locale.js';

  const STORE = 'monos-ui-gallery';

  // The choice survives a reload; a blocked or empty store just means the defaults.
  function readSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
      return {
        theme: themeNames.includes(saved.theme) ? saved.theme : 'gruvbox',
        mode: ['light', 'dark'].includes(saved.mode) ? saved.mode : 'system',
        font: fontNames.includes(saved.font) ? saved.font : 'mono',
        dir: saved.dir === 'rtl' ? 'rtl' : 'ltr',
        language: locales.some((item) => item.value === saved.locale) ? saved.locale : 'en-US',
      };
    } catch {
      return { theme: 'gruvbox', mode: 'system', font: 'mono', dir: 'ltr', language: 'en-US' };
    }
  }

  const initial = readSaved();
  let theme = initial.theme;
  let mode = initial.mode;
  let font = initial.font;
  // Right to left shows the kit mirrored, the way an Arabic or Hebrew page reads it.
  let dir = initial.dir;
  let language = initial.language;
  $: locale.set(language);
  let copied = false;
  let copyTimer = null;

  const INSTALL = 'npm install github:aa-blinov/monos-ui';
  const VERSION = pkg.version;
  const RELEASE_URL = `https://github.com/aa-blinov/monos-ui/releases/tag/v${VERSION}`;

  // The page reads in the order a product is built: how to start, tokens, the controls a
  // person acts on, what the page shows, how it is laid out and moved through,
  // what appears on top of it, and last the phone set.
  // Counted from the files, so the header never falls behind the kit.
  const componentCount = Object.keys(import.meta.glob('../src/components/*.svelte')).length;

  const groups = [
    {
      id: 'start-group',
      name: 'Get started',
      hint: 'Four steps from an empty project to a screen.',
      items: [['start', 'Quick start']],
    },
    {
      id: 'foundations',
      name: 'Foundations',
      hint: 'The tokens every other part is drawn from.',
      items: [
        ['palette', 'Palette'],
        ['theme-builder', 'Your theme'],
        ['type', 'Type'],
        ['motion', 'Motion'],
      ],
    },
    {
      id: 'inputs',
      name: 'Actions and inputs',
      hint: 'What a person presses, types and chooses.',
      items: [
        ['buttons', 'Buttons'],
        ['fields', 'Fields'],
        ['forms', 'Forms'],
        ['commerce', 'Shop'],
        ['landing', 'Landing blocks'],
        ['dates', 'Dates and times'],
        ['scheduling', 'Scheduling'],
        ['writing', 'Editing in place'],
        ['editors', 'Editors'],
        ['article', 'Articles'],
      ],
    },
    {
      id: 'display',
      name: 'Content',
      hint: 'Marks, surfaces and the data a page shows.',
      items: [
        ['chat', 'Chat'],
        ['marks', 'Chips'],
        ['surfaces', 'Surfaces'],
        ['data', 'Data'],
        ['charts', 'Charts'],
        ['table', 'Table'],
        ['media', 'Audio and video'],
        ['attachments', 'Pictures and files'],
        ['editor', 'Editor tools'],
        ['mindmap', 'Mind map'],
        ['extras', 'More parts'],
        ['empty', 'Empty'],
      ],
    },
    {
      id: 'structure-group',
      name: 'Layout and navigation',
      hint: 'How a page is arranged and how a person moves through it.',
      items: [
        ['layout', 'Layout'],
        ['structure', 'Structure'],
        ['navigation', 'Navigation'],
        ['menubar', 'Menu bar and keys'],
        ['app-shell', 'App shell'],
        ['site', 'Site chrome'],
        ['tree', 'Tree'],
        ['workspace', 'Workspace'],
        ['board', 'Ordering and board'],
      ],
    },
    {
      id: 'overlay-group',
      name: 'Overlays and feedback',
      hint: 'What appears over the page, and how it answers back.',
      items: [
        ['overlays', 'Overlays'],
        ['command', 'Command'],
        ['feedback', 'Feedback'],
        ['notices', 'Notices'],
        ['collab', 'Sign-in and people'],
      ],
    },
    {
      id: 'utility-group',
      name: 'Utilities',
      hint: 'Small helpers for custom parts.',
      items: [['utilities', 'Utilities']],
    },
    {
      id: 'mobile-group',
      name: 'Devices',
      hint: 'One kit from a desktop window to a watch: the five profiles, then the parts made for a phone.',
      items: [
        ['profiles', 'Profiles'],
        ['mobile', 'Mobile parts'],
      ],
    },
  ];

  let active = 'start';
  let sectionMenu;
  let search = '';
  let expanded = {};
  let searchEl;
  let mobileSearchEl;

  // The phone's list covers the page; choosing a section is the end of its job.
  function closeSectionMenu() {
    if (sectionMenu) sectionMenu.open = false;
  }

  function toggleGroup(id) {
    expanded = { ...expanded, [id]: !expanded[id] };
  }

  function focusSearch(event) {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    ) {
      return;
    }
    event.preventDefault();
    if (window.matchMedia?.('(min-width: 1024px)').matches) {
      searchEl?.focus();
    } else {
      if (sectionMenu) sectionMenu.open = true;
      requestAnimationFrame(() => mobileSearchEl?.focus());
    }
  }

  $: navGroups = navigationGroups(groups, { query: search, active, expanded });
  $: resultCount = navGroups.reduce((total, group) => total + group.matchCount, 0);
  $: activeGroup = groups.find((group) => group.items.some(([id]) => id === active))?.id || groups[0].id;
  $: activeName = groups.flatMap((group) => group.items).find(([id]) => id === active)?.[1] || 'Sections';

  // The palette swatches show what is on screen, so `system` resolves to the OS choice.
  let prefersDark = false;
  $: palette = themes[theme][mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode];
  $: applyTheme(theme, mode, font, dir, language);

  function applyTheme(nextTheme, nextMode, nextFont, nextDir, nextLocale) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = nextTheme;
    root.dataset.mode = nextMode;
    root.dataset.font = nextFont;
    root.dir = nextDir;
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({
          theme: nextTheme,
          mode: nextMode,
          font: nextFont,
          dir: nextDir,
          locale: nextLocale,
        }),
      );
    } catch {
      // Private windows and blocked storage refuse a write; the page still works.
    }
  }

  async function copyInstall() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(INSTALL);
      ok = true;
    } catch {
      // A clipboard permission can be refused; a selected field still copies in older browsers.
      try {
        const area = document.createElement('textarea');
        area.value = INSTALL;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand('copy');
        area.remove();
      } catch {
        ok = false;
      }
    }
    copied = ok;
    if (ok) {
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (copied = false), 2000);
    }
  }

  let observer;

  onMount(() => {
    const scheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (scheme) {
      prefersDark = scheme.matches;
      scheme.addEventListener?.('change', (event) => (prefersDark = event.matches));
    }
    document.title = `Monos UI ${VERSION}`;
    // The sections mount after the browser has resolved the hash, so a shared link has to jump again.
    if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
    // The section whose top has passed the upper fifth of the screen is the one being read.
    if (typeof IntersectionObserver === 'undefined') return;
    observer = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) active = hit.target.id;
      },
      { rootMargin: '-15% 0px -75% 0px' },
    );
    for (const [id] of groups.flatMap((group) => group.items)) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
  });

  let previewMenu;

  function onWindowPointerDown(event) {
    if (previewMenu?.open && !previewMenu.contains(event.target)) {
      previewMenu.open = false;
    }
  }

  function onWindowKeydown(event) {
    if (event.key === 'Escape' && previewMenu?.open) {
      previewMenu.open = false;
      return;
    }
    focusSearch(event);
  }

  onDestroy(() => {
    clearTimeout(copyTimer);
    observer?.disconnect();
  });
</script>

<svelte:window on:keydown={onWindowKeydown} on:pointerdown={onWindowPointerDown} />

<nav class="sticky top-0 z-20 border-b border-line bg-canvas" aria-label="Monos UI">
  <div class="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-6">
    <a href="#top" class="py-2 text-sm font-bold tracking-tight transition-colors duration-fast hover:text-ink"
      >Monos UI</a
    >
    <div class="flex items-center gap-5 text-whisper uppercase tracking-widest text-ink-faint">
      <a href="https://github.com/aa-blinov/monos-ui" class="py-2 transition-colors duration-fast hover:text-ink"
        >GitHub</a
      >
      <a
        href="https://github.com/aa-blinov/monos-ui/releases"
        class="py-2 transition-colors duration-fast hover:text-ink">Release</a
      >
      <a
        href="https://github.com/aa-blinov/monos-ui/tree/main/docs"
        class="py-2 transition-colors duration-fast hover:text-ink">Docs</a
      >
    </div>
  </div>
</nav>

<div id="top" class="mx-auto max-w-7xl px-6 pb-10 pt-10">
  <header class="pb-8">
    <h1 class="text-3xl font-bold tracking-tight">The desk, as a kit</h1>
    <p class="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
      Warm paper, one radius, ranked buttons and a quiet focus ring. Pick a palette and a mode; everything below is
      drawn from the same tokens.
    </p>
    <div class="mt-5 flex flex-wrap items-center gap-2">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <!-- A block that scrolls sideways must take keyboard focus (WCAG 2.1.1). -->
        <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
        <code
          tabindex="0"
          dir="ltr"
          aria-label="Install command"
          class="flex h-9 min-w-0 flex-1 items-center overflow-x-auto whitespace-nowrap rounded-ui border bg-surface px-3 font-mono text-xs text-ink-soft {copied
            ? '!border-accent-text'
            : 'border-line'}">{INSTALL}</code
        >
        <Button
          variant="secondary"
          size="md"
          class="h-9 shrink-0 {copied ? '!border-accent-text !text-accent-text' : ''}"
          on:click={copyInstall}>{copied ? 'Copied' : 'Copy'}</Button
        >
        <span class="sr-only" aria-live="polite">{copied ? 'Install command copied' : ''}</span>
      </div>

      <details bind:this={previewMenu} class="group relative w-full shrink-0 sm:w-auto">
        <summary
          class="flex h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-ui border border-line-control bg-surface px-3 text-xs text-ink-soft outline-none transition-colors duration-fast hover:border-ink-faint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] [&::-webkit-details-marker]:hidden"
        >
          <span class="font-bold uppercase tracking-widest text-ink">Preview settings</span>
          <span class="truncate text-ink-faint" dir="auto"
            >{themes[theme].name}, {mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'}</span
          >
          <svg
            class="h-3.5 w-3.5 shrink-0 text-ink-soft transition-transform duration-fast group-open:rotate-180"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 4.5 6 7.5 9 4.5"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </summary>
        <div
          class="mt-2 grid gap-3 rounded-ui border border-line bg-canvas p-3 shadow-overlay sm:absolute sm:end-0 sm:top-full sm:z-20 sm:w-80"
        >
          <Select
            label="Theme"
            bind:value={theme}
            options={themeNames.map((id) => ({ value: id, label: themes[id].name }))}
            size="sm"
          />
          <Select
            label="Font"
            bind:value={font}
            options={fontNames.map((id) => ({ value: id, label: fonts[id].name }))}
            size="sm"
          />
          <Select label="Locale" bind:value={language} options={locales} size="sm" />
          <SegmentedControl
            label="Mode"
            full
            bind:value={mode}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            size="sm"
          />
          <SegmentedControl
            label="Direction"
            full
            bind:value={dir}
            options={[
              { value: 'ltr', label: 'LTR' },
              { value: 'rtl', label: 'RTL' },
            ]}
            size="sm"
          />
        </div>
      </details>
    </div>
    <p class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-whisper uppercase tracking-widest text-ink-faint">
      <span>{componentCount} components</span>
      <span>6 themes, 2 modes</span>
      <span>Svelte 4 + 5, RTL ready</span>
    </p>
  </header>

  <div class="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
    <aside class="hidden lg:block">
      <nav
        class="gallery-sidebar-scroll sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto pb-8 pt-8 pe-2"
        aria-label="Sections"
      >
        <div class="mb-5">
          <SearchField
            bind:value={search}
            bind:inputEl={searchEl}
            label="Search components"
            placeholder="Find a component"
            size="sm"
          />
          <div
            class="mt-2 flex items-center justify-between gap-2 whitespace-nowrap text-whisper uppercase tracking-wider text-ink-faint"
          >
            <span aria-live="polite">{search ? `${resultCount} found` : 'Sections'}</span>
            <a
              href="https://github.com/aa-blinov/monos-ui/blob/main/docs/components.md"
              class="shrink-0 transition-colors duration-fast hover:text-accent-text">API docs</a
            >
          </div>
        </div>

        {#if navGroups.length === 0}
          <p class="py-3 text-xs text-ink-soft">No sections found.</p>
        {/if}

        {#each navGroups as group}
          <div class="mb-5">
            <a
              href="#{group.id}"
              class="block py-1 text-whisper font-bold uppercase tracking-widest transition-colors duration-fast hover:text-ink {activeGroup ===
              group.id
                ? 'text-ink'
                : 'text-ink-soft'}">{group.index + 1}. {group.name}</a
            >
            <ul class="mt-1.5 space-y-0.5 border-l border-line">
              {#each group.items as [id, name]}
                <li>
                  <a
                    href="#{id}"
                    aria-current={active === id ? 'location' : undefined}
                    class="-ms-px block border-l py-1 ps-3 text-xs transition-colors duration-fast hover:text-ink {active ===
                    id
                      ? 'border-accent-text bg-[color-mix(in_srgb,var(--ui-accent)_10%,transparent)] font-bold text-ink'
                      : 'border-transparent text-ink-faint'}">{name}</a
                  >
                </li>
              {/each}
            </ul>
            {#if group.canToggle}
              <button
                type="button"
                class="mt-1 ps-3 text-whisper uppercase tracking-widest text-ink-faint transition-colors duration-fast hover:text-accent-text"
                on:click={() => toggleGroup(group.id)}
                >{group.expanded ? 'Show less' : `Show all (${group.matchCount})`}</button
              >
            {/if}
          </div>
        {/each}
      </nav>
    </aside>

    <main class="min-w-0">
      <nav
        class="sticky top-[calc(3rem-1px)] z-10 -mx-6 border-b border-line bg-canvas px-6 py-2 lg:hidden"
        aria-label="Jump to a section"
      >
        <details bind:this={sectionMenu}>
          <summary
            class="flex cursor-pointer list-none items-center gap-2 text-whisper uppercase tracking-widest text-ink-faint"
          >
            {activeName}
            <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m6 9 6 6 6-6"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </summary>
          <div class="mt-3 max-h-[60vh] overflow-y-auto pb-2">
            <SearchField
              bind:value={search}
              bind:inputEl={mobileSearchEl}
              label="Search components"
              placeholder="Find a component"
              size="sm"
            />
            <p class="mt-2 text-whisper uppercase tracking-widest text-ink-faint" aria-live="polite">
              {search ? `${resultCount} found` : 'All sections'}
            </p>
            <div class="mt-3 space-y-3">
              {#if navGroups.length === 0}
                <p class="text-xs text-ink-soft">No sections found.</p>
              {/if}
              {#each navGroups as group}
                <div>
                  <p class="text-whisper font-bold uppercase tracking-widest text-ink-soft">{group.name}</p>
                  <div
                    class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-whisper uppercase tracking-widest text-ink-faint"
                  >
                    {#each group.items as [id, name]}
                      <a
                        href="#{id}"
                        aria-current={active === id ? 'location' : undefined}
                        class="-my-0.5 py-1.5 transition-colors duration-fast hover:text-ink {active === id
                          ? 'font-bold text-accent-text'
                          : ''}"
                        on:click={closeSectionMenu}>{name}</a
                      >
                    {/each}
                  </div>
                  {#if group.canToggle}
                    <button
                      type="button"
                      class="mt-1 text-whisper uppercase tracking-widest text-ink-faint transition-colors duration-fast hover:text-accent-text"
                      on:click={() => toggleGroup(group.id)}
                      >{group.expanded ? 'Show less' : `Show all (${group.matchCount})`}</button
                    >
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        </details>
      </nav>

      <GroupHeading index={1} id="start-group" name={groups[0].name} hint={groups[0].hint} />
      <QuickStart />

      <GroupHeading index={2} id="foundations" name={groups[1].name} hint={groups[1].hint} />
      <PaletteSection {palette} />
      <ThemeBuilderSection />
      <TypeSection bind:font />
      <MotionSection />

      <GroupHeading index={3} id="inputs" name={groups[2].name} hint={groups[2].hint} />
      <ButtonsSection />
      <FieldsSection />
      <FormsSection />
      <CommerceSection />
      <LandingSection />
      <DatesSection />
      <SchedulingSection />
      <WritingSection />
      <EditorsSection />
      <ArticleSection />

      <GroupHeading index={4} id="display" name={groups[3].name} hint={groups[3].hint} />
      <ChatSection />
      <MarksSection />
      <SurfacesSection />
      <DataSection />
      <ChartsSection />
      <TableSection />
      <MediaSection />
      <AttachmentsSection />
      <EditorSection />
      <MindMapSection />
      <ExtrasSection />
      <EmptySection />

      <GroupHeading index={5} id="structure-group" name={groups[4].name} hint={groups[4].hint} />
      <LayoutSection />
      <StructureSection />
      <AppShellSection />
      <SiteSection />
      <NavigationSection />
      <ShortcutsSection />
      <TreeSection />
      <WorkspaceSection />
      <BoardSection />

      <GroupHeading index={6} id="overlay-group" name={groups[5].name} hint={groups[5].hint} />
      <OverlaysSection />
      <CommandSection />
      <FeedbackSection />
      <NoticesSection />
      <CollabSection />

      <GroupHeading index={7} id="utility-group" name={groups[6].name} hint={groups[6].hint} />
      <UtilitiesSection />

      <GroupHeading index={8} id="mobile-group" name={groups[7].name} hint={groups[7].hint} />
      <ProfilesSection />
      <MobileSection />
    </main>
  </div>

  <footer
    class="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-faint"
  >
    <p>
      MIT, Svelte 4 and 5, Tailwind 3, <a href={RELEASE_URL} class="transition-colors duration-fast hover:text-ink"
        >v{VERSION}</a
      >
    </p>
    <p>
      <a href="https://github.com/aa-blinov/monos-ui" class="transition-colors duration-fast hover:text-ink">GitHub</a>,
      <a href="https://github.com/aa-blinov/monos-ui/releases" class="transition-colors duration-fast hover:text-ink"
        >Release</a
      >
    </p>
  </footer>
</div>

<Toaster />
