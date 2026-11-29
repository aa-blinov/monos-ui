<script>
  import { locale } from '../locale.js';
  import { Button, MaskedField, Price, ProductCard, QuantityStepper, VariantPicker, toast } from '../../src/index.js';

  const base = import.meta.env.BASE_URL;
  const photo = (file) => `${base}media/photos/${file}`;

  const products = [
    {
      id: 'spiral',
      title: 'Dusk spiral print',
      image: photo('dusk-spiral.jpg'),
      price: 48,
      compareAt: 64,
      badge: 'Sale',
      rating: 4.5,
      ratingCount: 128,
    },
    {
      id: 'moss',
      title: 'Moss rings, framed',
      image: photo('moss-rings.jpg'),
      price: 120,
      rating: 4,
      ratingCount: 36,
      description: 'Oak frame, museum glass, ready to hang.',
    },
    {
      id: 'mandelbrot',
      title: 'Mandelbrot notebook',
      image: photo('mandelbrot.jpg'),
      price: 18,
      badge: 'New',
    },
  ];

  // The swatch colours are the product's data, so they live here, not in the kit.
  const colours = [
    { value: 'moss', label: 'Moss', swatch: '#5b7553' },
    { value: 'clay', label: 'Clay', swatch: '#b5654a' },
    { value: 'ink', label: 'Ink', swatch: '#1f2a44' },
    { value: 'paper', label: 'Paper', swatch: '#f4efe4' },
    { value: 'sun', label: 'Sun', swatch: '#e2b33c', available: false },
  ];
  const sizes = [
    { value: 'xs', label: 'XS', available: false },
    { value: 's', label: 'S' },
    { value: 'm', label: 'M' },
    { value: 'l', label: 'L' },
    { value: 'xl', label: 'XL' },
  ];

  let colour = 'moss';
  let size = 'm';
  let quantity = 2;
  let phone = '';
  let card = '';
  let expiry = '';
  let amount = 1250.5;

  $: lineTotal = 48 * quantity;
</script>

<section id="commerce" class="mt-12 scroll-mt-20">
  <h2 class="text-lg font-bold tracking-tight">Shop</h2>
  <p class="mt-1 max-w-prose text-xs text-ink-soft">
    The parts of a product page and a checkout. Prices use the locale's currency format and say "now" and "was" to a
    screen reader; a card opens its product through one link while its buttons stay buttons; masks write their own
    separators and send the raw characters.
  </p>

  <h3 class="mt-6 text-sm font-bold">Product cards</h3>
  <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {#each products as product (product.id)}
      <ProductCard {...product} href="#commerce" currency="EUR" locale={$locale}>
        <svelte:fragment slot="actions">
          <Button size="sm" variant="secondary" on:click={() => toast({ title: `${product.title} added to the cart` })}
            >Add</Button
          >
        </svelte:fragment>
      </ProductCard>
    {/each}
  </div>

  <div class="mt-8 grid gap-8 lg:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Variants</h3>
      <div class="mt-3 space-y-5">
        <VariantPicker label="Colour" options={colours} bind:value={colour} name="colour" />
        <VariantPicker label="Size" options={sizes} bind:value={size} name="size" />
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Cart row</h3>
      <ProductCard
        locale={$locale}
        class="mt-3"
        layout="horizontal"
        title="Dusk spiral print"
        href="#commerce"
        image={photo('dusk-spiral.jpg')}
        description="A3, matte paper, {colours.find((c) => c.value === colour)?.label}, {size.toUpperCase()}"
      >
        <div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1.5">
          <div class="relative z-10">
            <QuantityStepper bind:value={quantity} min={1} max={10} label="Quantity of Dusk spiral print" />
          </div>
          <Price amount={lineTotal} currency="EUR" locale={$locale} />
        </div>
      </ProductCard>
    </div>
  </div>

  <div class="mt-8 grid gap-8 lg:grid-cols-2">
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Prices</h3>
      <div class="mt-3 space-y-3">
        <div><Price amount={79} compareAt={99} currency="EUR" locale="de-DE" size="lg" /></div>
        <div><Price amount={1299} currency="USD" locale="en-US" /></div>
        <div><Price amount={4990} compareAt={5990} currency="RUB" locale="ru-RU" fractionDigits={0} size="sm" /></div>
        <div><Price amount={2500} currency="JPY" locale="ja-JP" size="sm" /></div>
      </div>
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-bold">Masked fields</h3>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">
        <MaskedField
          locale={$locale}
          label="Phone"
          mask="+7 (999) 999-99-99"
          inputmode="tel"
          autocomplete="tel"
          bind:value={phone}
          hint={phone ? `Sends ${phone}` : 'Paste any form of the number'}
        />
        <MaskedField
          locale={$locale}
          label="Card number"
          mask="9999 9999 9999 9999"
          autocomplete="cc-number"
          bind:value={card}
        />
        <MaskedField
          locale={$locale}
          label="Expiry"
          mask="99/99"
          placeholder="MM/YY"
          autocomplete="cc-exp"
          bind:value={expiry}
        />
        <MaskedField
          label="Amount"
          currency="EUR"
          locale={$locale}
          bind:value={amount}
          hint="Shown as currency on blur"
        />
      </div>
    </div>
  </div>
</section>
