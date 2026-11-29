<script>
  import { locale } from '../locale.js';
  import { AvatarGroup, Button, NotificationCenter, PasswordField, TextField, Tour } from '../../src/index.js';

  let signInPassword = '';
  let newPassword = '';
  const rules = [
    { label: 'At least 12 characters', test: (value) => [...value].length >= 12 },
    { label: 'A number or a symbol', test: (value) => /[\p{N}\p{P}\p{S}]/u.test(value) },
    { label: 'Not the same as the email', test: (value) => Boolean(value) && value !== 'ada@example.com' },
  ];

  const team = [
    { name: 'Ada Lovelace', status: 'online' },
    { name: 'Grace Hopper', status: 'away' },
    { name: 'Alan Turing' },
    { name: 'Katherine Johnson', status: 'online' },
    { name: 'Edsger Dijkstra', status: 'offline' },
    { name: 'Barbara Liskov' },
    { name: 'Donald Knuth', status: 'online' },
  ];

  // Fixed offsets from the moment the page opened, so the times read naturally.
  const opened = Date.now();
  let notifications = [
    {
      id: 'n1',
      title: 'Grace commented on Garden',
      body: '"Move the tomatoes to the south bed?"',
      time: opened - 4 * 60 * 1000,
    },
    { id: 'n2', title: 'Ada shared Trip to Porto with you', time: opened - 52 * 60 * 1000 },
    {
      id: 'n3',
      title: 'Sync finished',
      body: '12 notes are the same here and on GitHub.',
      time: opened - 3 * 60 * 60 * 1000,
      read: true,
    },
    { id: 'n4', title: 'Alan mentioned you in Reading list', time: opened - 26 * 60 * 60 * 1000, read: true },
  ];
  let arrived = 0;
  const incoming = ['Katherine edited Taxes 2025', 'Barbara invited you to Work', 'Donald replied in Garden'];

  function addNotification() {
    const title = incoming[arrived % incoming.length];
    arrived += 1;
    notifications = [{ id: `new-${arrived}`, title, time: Date.now() }, ...notifications];
  }

  let tourOpen = false;
  let tourStep = 0;
  let tourResult = '';
  const tourSteps = [
    {
      target: '#collab-password',
      title: 'A new password',
      body: 'The meter and the checklist answer as you type; the eye button shows what you wrote.',
    },
    {
      target: '#collab-team',
      title: 'Who is here',
      body: 'The stack folds past four people. The +3 button lists the rest with their status.',
      placement: 'top',
    },
    {
      target: '#collab-bell',
      title: 'What happened',
      body: 'Unread notifications come first. The count is part of the bell’s name, not only the badge.',
      placement: 'left',
    },
    { target: '#collab-missing', title: 'A step without a target', body: 'It waits in the middle of the window.' },
  ];

  function startTour() {
    tourStep = 0;
    tourResult = '';
    tourOpen = true;
  }
</script>

<section id="collab" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Sign-in and people</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    A password field with a strength meter, a stack of people, a notification centre and a guided tour.
  </p>

  <div class="mt-6 grid gap-10 md:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Sign in</h3>
      <form class="mt-3 space-y-4" on:submit|preventDefault>
        <TextField label="Email" type="email" autocomplete="username" value="ada@example.com" />
        <PasswordField label="Password" bind:value={signInPassword} hint="Caps Lock is off." />
      </form>
    </div>
    <div id="collab-password" class="min-w-0">
      <h3 class="text-sm font-bold">New password</h3>
      <PasswordField
        class="mt-3"
        label="New password"
        autocomplete="new-password"
        bind:value={newPassword}
        strength
        requirements={rules}
      />
    </div>
  </div>

  <div class="mt-10 grid gap-10 md:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">People</h3>
      <div class="mt-3 flex flex-wrap items-center gap-6">
        <span id="collab-team" class="inline-flex"><AvatarGroup people={team} /></span>
        <AvatarGroup people={team.slice(0, 3)} size="md" />
        <AvatarGroup people={team} max={2} size="xs" />
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Notifications</h3>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <span id="collab-bell" class="inline-flex"
          ><NotificationCenter locale={$locale} bind:items={notifications} /></span
        >
        <Button variant="secondary" size="sm" on:click={addNotification}>Send a notification</Button>
      </div>
    </div>
  </div>

  <div class="mt-10">
    <h3 class="text-sm font-bold">Tour</h3>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <Button variant="secondary" on:click={startTour}>Start the tour</Button>
      <p class="text-xs text-ink-faint" aria-live="polite">{tourResult}</p>
    </div>
    <Tour
      steps={tourSteps}
      bind:open={tourOpen}
      bind:step={tourStep}
      on:finish={() => (tourResult = 'Tour finished.')}
      on:skip={(event) => (tourResult = `Tour skipped at step ${event.detail.step + 1}.`)}
    />
  </div>
</section>
