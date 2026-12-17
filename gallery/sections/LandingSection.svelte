<script>
  import { CalendarDays, Lock, PenLine, Search, Share2, WifiOff } from 'lucide-svelte';
  import { locale } from '../locale.js';
  import {
    Accordion,
    Button,
    CodeBlock,
    Notice,
    PricingTable,
    SegmentedControl,
    TextField,
    Testimonials,
  } from '../../src/index.js';

  const base = import.meta.env.BASE_URL;
  const photo = (file) => `${base}media/photos/${file}`;

  const features = [
    { icon: PenLine, title: 'Write without friction', text: 'Plain text with headings and lists, saved as you type.' },
    { icon: Search, title: 'Find anything', text: 'One search over notes, tags and attachments, with typos forgiven.' },
    { icon: WifiOff, title: 'Works offline', text: 'Edits wait on the device and sync the moment you are back.' },
    { icon: Share2, title: 'Share a page', text: 'Send a read-only link or invite people to edit with you.' },
    { icon: CalendarDays, title: 'Plan the week', text: 'Turn a list into a schedule and see it beside your notes.' },
    { icon: Lock, title: 'Private by default', text: 'Encrypted at rest and in transit; nothing is sold or shown.' },
  ];

  // Invented names drawn as text: a placeholder for the customers' own marks.
  const wordmarks = [
    { name: 'Northfield', style: 'font-bold tracking-tight' },
    { name: 'brightline', style: 'italic tracking-wide' },
    { name: 'QUARRY', style: 'font-bold tracking-[0.3em]' },
    { name: 'Tessellate', style: 'font-normal tracking-tight' },
    { name: 'Meridian Labs', style: 'font-bold' },
    { name: 'paperhouse', style: 'tracking-widest' },
  ];

  let period = 'monthly';
  const plans = [
    {
      id: 'free',
      name: 'Free',
      description: 'For one person and a few notebooks.',
      price: 0,
      currency: 'USD',
      cta: { label: 'Start free', href: '#landing' },
      features: ['Up to 3 notebooks', 'Sync on 2 devices', 'Search and tags'],
    },
    {
      id: 'pro',
      name: 'Pro',
      description: 'Everything you need to write every day.',
      price: { monthly: 8, yearly: 80 },
      currency: 'USD',
      highlighted: true,
      badge: 'Most popular',
      cta: { label: 'Try Pro', href: '#landing' },
      features: ['Unlimited notebooks', 'Sync on every device', 'Offline mode', 'Version history, 30 days'],
    },
    {
      id: 'team',
      name: 'Team',
      description: 'Shared spaces with roles and billing in one place.',
      price: { monthly: 14, yearly: 144 },
      currency: 'USD',
      cta: { label: 'Talk to us', href: '#landing' },
      features: ['Everything in Pro', 'Shared notebooks', 'Admin roles', 'Version history, 1 year'],
    },
  ];
  const comparison = [
    { group: 'Writing', label: 'Notebooks', values: { free: '3', pro: 'Unlimited', team: 'Unlimited' } },
    { group: 'Writing', label: 'Offline mode', values: { free: false, pro: true, team: true } },
    { group: 'Writing', label: 'Version history', values: { free: false, pro: '30 days', team: '1 year' } },
    { group: 'Sharing', label: 'Read-only links', values: { free: true, pro: true, team: true } },
    { group: 'Sharing', label: 'Shared notebooks', values: { free: false, pro: false, team: true } },
    { group: 'Sharing', label: 'Admin roles', values: { free: false, pro: false, team: true } },
  ];

  const quotes = [
    {
      id: 'ada',
      quote: 'I stopped keeping three apps open. My notes, my week and my reading list finally live in one place.',
      name: 'Ada Byron',
      role: 'Engineer',
      company: 'Northfield',
      rating: 5,
    },
    {
      id: 'grace',
      quote: 'Search finds the note I half remember, even when I spell it wrong. That alone pays for the plan.',
      name: 'Grace Hopper',
      role: 'Researcher',
      company: 'Meridian Labs',
      rating: 5,
    },
    {
      id: 'alan',
      quote: 'It works on the train with no signal, and everything is there when I get to the office.',
      name: 'Alan Turing',
      role: 'Designer',
      company: 'Paperhouse',
      rating: 4,
    },
    {
      id: 'katherine',
      quote: 'Sharing a read-only page with a client takes one click, and they never need an account.',
      name: 'Katherine Johnson',
      role: 'Consultant',
      company: 'Quarry',
      rating: 5,
    },
  ];
  let quoteLayout = 'grid';

  const faq = [
    {
      id: 'trial',
      title: 'Is there a free trial of Pro?',
      content: 'Yes. Pro is free for 14 days, and you can go back to Free at any time without losing a note.',
    },
    {
      id: 'export',
      title: 'Can I take my notes with me?',
      content: 'Every notebook exports to Markdown files in a zip, with attachments in their own folder.',
    },
    {
      id: 'team',
      title: 'How does billing work for a team?',
      content: 'One invoice for the whole team. Add or remove people whenever you like; the next bill follows.',
    },
  ];

  let email = '';
  let emailError = '';
  let subscribed = '';
  function subscribe() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      emailError = 'Enter an email address, like name@example.com.';
      subscribed = '';
      return;
    }
    emailError = '';
    subscribed = email.trim();
    email = '';
  }

  const code = {
    hero: `<section class="grid items-center gap-10 lg:grid-cols-2">
  <div>
    <p class="text-xs font-bold uppercase tracking-widest text-ink-soft">Notes for busy weeks</p>
    <h1 class="mt-3 text-display-lg font-bold text-ink">Notes that keep up with you.</h1>
    <p class="mt-5 max-w-prose text-base leading-relaxed text-ink-soft">
      Write, find and plan in one quiet place, on every device, even offline.
    </p>
    <div class="mt-8 flex flex-wrap gap-3">
      <Button size="lg">Start free</Button>
      <Button size="lg" variant="secondary">See pricing</Button>
    </div>
  </div>
  <img src="/desk.jpg" alt="A desk with an open notebook" class="aspect-[16/9] w-full rounded-ui lg:aspect-[4/3] object-cover" />
</section>`,
    features: `<ul class="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
  {#each features as feature}
    <li>
      <span class="inline-flex h-10 w-10 items-center justify-center rounded-ui border border-line bg-surface">
        <svelte:component this={feature.icon} class="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 class="mt-4 text-sm font-bold text-ink">{feature.title}</h3>
      <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">{feature.text}</p>
    </li>
  {/each}
</ul>`,
    logos: `<section aria-labelledby="customers">
  <h2 id="customers" class="text-center text-xs uppercase tracking-widest text-ink-soft">
    Trusted by teams at
  </h2>
  <ul class="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
    {#each customers as customer}
      <li><img src={customer.logo} alt={customer.name} class="h-6 w-auto opacity-80" /></li>
    {/each}
  </ul>
</section>`,
    pricing: `<PricingTable
  {plans}
  features={comparison}
  bind:period
  locale="en-US"
  stickyOffset="4rem"
  on:select={(event) => track(event.detail.plan.id)}
/>`,
    quotes: `<Testimonials items={quotes} layout="grid" label="What customers say" />
<Testimonials items={quotes} layout="carousel" label="What customers say" />`,
    faq: `<h2 class="text-display-sm font-bold text-ink">Questions</h2>
<Accordion items={faq} label="Questions" headingLevel={3} class="mt-6" />`,
    cta: `<section class="rounded-ui border border-line bg-surface px-6 py-12 text-center sm:px-12">
  <h2 class="mx-auto max-w-xl text-display-sm font-bold text-ink">Your week, written down.</h2>
  <p class="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft">Free for one person, forever.</p>
  <div class="mt-8 flex flex-wrap justify-center gap-3">
    <Button size="lg">Start free</Button>
    <Button size="lg" variant="secondary">Talk to us</Button>
  </div>
</section>`,
    newsletter: `<form class="flex flex-wrap items-end gap-3" on:submit|preventDefault={subscribe}>
  <TextField label="Email" type="email" autocomplete="email" bind:value={email}
    error={emailError} variant="boxed" class="min-w-0 flex-1 basis-56" />
  <Button type="submit">Subscribe</Button>
</form>
{#if subscribed}
  <Notice tone="success" title="You are on the list">
    We sent a link to {subscribed} to confirm.
  </Notice>
{/if}`,
  };
</script>

<section id="landing" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Landing blocks</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    Recipes for a marketing page, built only from kit parts and the display type steps. Each block shows its markup with
    a copy button; take it, then change the words. The display headings grow with the window between a floor and a
    ceiling, so a phone still fits them.
  </p>

  <!-- Hero -->
  <div class="mt-8">
    <h3 class="text-sm font-bold">Hero</h3>
    <div class="mt-3 overflow-hidden rounded-ui border border-line bg-canvas p-6 sm:p-10">
      <div class="grid items-center gap-10 lg:grid-cols-2">
        <div class="min-w-0">
          <p class="text-xs font-bold uppercase tracking-widest text-ink-soft">Notes for busy weeks</p>
          <h4 class="mt-3 text-display-lg font-bold text-ink">Notes that keep up with you.</h4>
          <p class="mt-5 max-w-prose text-base leading-relaxed text-ink-soft">
            Write, find and plan in one quiet place, on every device, even offline.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <Button size="lg">Start free</Button>
            <Button size="lg" variant="secondary">See pricing</Button>
          </div>
        </div>
        <img
          src={photo('moss-rings.jpg')}
          alt="Rings of moss on a dark ground"
          loading="lazy"
          class="aspect-[16/9] w-full rounded-ui lg:aspect-[4/3] border border-line object-cover"
        />
      </div>
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.hero} language="svelte" maxHeight="14rem" label="Hero markup" />
    </details>
  </div>

  <!-- Feature grid -->
  <div class="mt-12">
    <h3 class="text-sm font-bold">Feature grid</h3>
    <div class="mt-3 rounded-ui border border-line bg-canvas p-6 sm:p-10">
      <h4 class="max-w-xl text-display-sm font-bold text-ink">Everything a note needs, nothing it does not.</h4>
      <ul class="m-0 mt-10 grid list-none gap-x-8 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {#each features as feature (feature.title)}
          <li class="min-w-0">
            <span
              class="inline-flex h-10 w-10 items-center justify-center rounded-ui border border-line bg-surface text-ink"
            >
              <svelte:component this={feature.icon} class="h-5 w-5" aria-hidden="true" />
            </span>
            <p class="mt-4 text-sm font-bold text-ink">{feature.title}</p>
            <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">{feature.text}</p>
          </li>
        {/each}
      </ul>
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.features} language="svelte" maxHeight="14rem" label="Feature grid markup" />
    </details>
  </div>

  <!-- Logo cloud -->
  <div class="mt-12">
    <h3 class="text-sm font-bold">Logo cloud</h3>
    <div class="mt-3 rounded-ui border border-line bg-canvas px-6 py-10">
      <p class="text-center text-xs uppercase tracking-widest text-ink-soft">Trusted by teams at</p>
      <ul
        class="m-0 mt-6 flex list-none flex-wrap items-center justify-center gap-x-10 gap-y-4 p-0 text-lg text-ink-soft"
      >
        {#each wordmarks as mark (mark.name)}
          <li class={mark.style}>{mark.name}</li>
        {/each}
      </ul>
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.logos} language="svelte" maxHeight="14rem" label="Logo cloud markup" />
    </details>
  </div>

  <!-- Pricing -->
  <div class="mt-12">
    <h3 class="text-sm font-bold">Pricing</h3>
    <div class="mt-3 rounded-ui border border-line bg-canvas p-6 sm:p-10">
      <h4 class="text-center text-display-sm font-bold text-ink">Simple plans</h4>
      <p class="mx-auto mt-3 max-w-md text-center text-sm text-ink-soft">
        Start free. Upgrade when your notes outgrow it.
      </p>
      <PricingTable
        class="mt-8"
        {plans}
        features={comparison}
        bind:period
        locale={$locale}
        headingLevel={5}
        stickyOffset="3.1rem"
        label="Plans for the notes app"
      />
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.pricing} language="svelte" maxHeight="14rem" label="Pricing markup" />
    </details>
  </div>

  <!-- Testimonials -->
  <div class="mt-12">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h3 class="text-sm font-bold">Testimonials</h3>
      <SegmentedControl
        label="Testimonial layout"
        size="sm"
        bind:value={quoteLayout}
        options={[
          { value: 'grid', label: 'Grid' },
          { value: 'carousel', label: 'Carousel' },
        ]}
      />
    </div>
    <div class="mt-3 rounded-ui border border-line bg-canvas p-6 sm:p-10">
      <Testimonials items={quotes} layout={quoteLayout} label="What customers say" />
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.quotes} language="svelte" maxHeight="14rem" label="Testimonials markup" />
    </details>
  </div>

  <!-- FAQ -->
  <div class="mt-12">
    <h3 class="text-sm font-bold">Questions</h3>
    <div class="mt-3 grid gap-8 rounded-ui border border-line bg-canvas p-6 sm:p-10 lg:grid-cols-[1fr_2fr]">
      <div>
        <h4 class="text-display-sm font-bold text-ink">Questions</h4>
        <p class="mt-3 text-sm text-ink-soft">Still stuck? Write to us and a person answers.</p>
      </div>
      <Accordion items={faq} label="Questions about the notes app" headingLevel={5} />
    </div>
    <details class="mt-3">
      <summary class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
        >Show code</summary
      >
      <CodeBlock class="mt-2" code={code.faq} language="svelte" maxHeight="14rem" label="Questions markup" />
    </details>
  </div>

  <!-- CTA band and newsletter -->
  <div class="mt-12 grid gap-8 xl:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Call to action</h3>
      <div class="mt-3 rounded-ui border border-line bg-surface px-6 py-12 text-center sm:px-12">
        <h4 class="mx-auto max-w-xl text-display-sm font-bold text-ink">Your week, written down.</h4>
        <p class="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft">Free for one person, forever.</p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg">Start free</Button>
          <Button size="lg" variant="secondary">Talk to us</Button>
        </div>
      </div>
      <details class="mt-3">
        <summary
          class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
          >Show code</summary
        >
        <CodeBlock class="mt-2" code={code.cta} language="svelte" maxHeight="14rem" label="Call to action markup" />
      </details>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Newsletter</h3>
      <div class="mt-3 rounded-ui border border-line bg-canvas px-6 py-10">
        <h4 class="text-base font-bold text-ink">A short letter, once a month</h4>
        <p class="mt-1.5 text-sm text-ink-soft">New features and one good idea for your notes. No spam.</p>
        <form class="mt-6 flex flex-wrap items-end gap-3" novalidate on:submit|preventDefault={subscribe}>
          <TextField
            label="Email"
            type="email"
            autocomplete="email"
            bind:value={email}
            error={emailError}
            variant="boxed"
            class="min-w-0 flex-1 basis-56"
          />
          <Button type="submit">Subscribe</Button>
        </form>
        {#if subscribed}
          <Notice tone="success" title="You are on the list" class="mt-4">
            We sent a link to {subscribed} to confirm.
          </Notice>
        {/if}
      </div>
      <details class="mt-3">
        <summary
          class="cursor-pointer select-none text-xs text-ink-faint transition-colors duration-fast hover:text-ink"
          >Show code</summary
        >
        <CodeBlock class="mt-2" code={code.newsletter} language="svelte" maxHeight="14rem" label="Newsletter markup" />
      </details>
    </div>
  </div>
</section>
