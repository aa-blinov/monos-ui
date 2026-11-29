import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import PricingTable, { yearlySaving } from '../src/components/PricingTable.svelte';
import Testimonial from '../src/components/Testimonial.svelte';
import Testimonials from '../src/components/Testimonials.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => cleanup());

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    currency: 'USD',
    cta: { label: 'Start free', href: '#free' },
    features: ['3 notebooks'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: { monthly: 10, yearly: 96 },
    currency: 'USD',
    highlighted: true,
    cta: { label: 'Try Pro', href: '#pro' },
    features: ['Unlimited notebooks', 'Offline mode'],
  },
  {
    id: 'team',
    name: 'Team',
    price: { monthly: 20, yearly: 240 },
    currency: 'USD',
    cta: { label: 'Talk to us', href: '#team' },
  },
  { id: 'big', name: 'Enterprise', price: 'Custom', cta: { label: 'Contact', href: '#big' } },
];
const features = [
  { group: 'Writing', label: 'Offline mode', values: { free: false, pro: true, team: true } },
  { group: 'Writing', label: 'History', values: { free: false, pro: '30 days', team: '1 year' } },
  { group: 'Sharing', label: 'Links', values: { free: true, pro: true, team: true } },
];

const card = (name) => document.querySelector(`[data-plan="${name}"]`);

describe('PricingTable', () => {
  test('a saving is the yearly price against twelve monthly ones', () => {
    expect(yearlySaving({ monthly: 10, yearly: 96 })).toBe(20);
    expect(yearlySaving({ monthly: 20, yearly: 240 })).toBe(0);
    expect(yearlySaving({ monthly: 10, yearly: 150 })).toBe(0);
    expect(yearlySaving({ monthly: 0, yearly: 0 })).toBe(0);
    expect(yearlySaving(12)).toBe(0);
    expect(yearlySaving({ monthly: 10 })).toBe(0);
  });

  test('the switch moves every price between its monthly and yearly amount', async () => {
    render(PricingTable, { props: { plans, locale: 'en-US' } });
    expect(card('pro').textContent).toContain('$10');
    expect(card('pro').textContent).toContain('per month');
    await fireEvent.click(screen.getByRole('button', { name: /Yearly/ }));
    expect(card('pro').textContent).toContain('$96');
    expect(card('pro').textContent).toContain('per year');
    // A plan with one price for both periods keeps it; a word price stays a word.
    expect(card('free').textContent).toContain('$0');
    expect(card('free').textContent).not.toContain('per year');
    expect(card('big').textContent).toContain('Custom');
  });

  test('the best saving is on the switch and each plan says its own, as words', async () => {
    render(PricingTable, { props: { plans, locale: 'en-US' } });
    const yearly = screen.getByRole('button', { name: /Yearly/ });
    expect(yearly.textContent).toContain('Save 20%');
    expect(card('pro').textContent).not.toContain('Save');
    await fireEvent.click(yearly);
    expect(card('pro').textContent).toContain('Save 20%');
    expect(card('team').textContent).not.toContain('Save');
  });

  test('a plan with no yearly amount keeps its monthly price and says per month', async () => {
    const mixed = [{ id: 'm', name: 'Monthly only', price: { monthly: 9, yearly: null }, currency: 'USD' }, plans[1]];
    render(PricingTable, { props: { plans: mixed, period: 'yearly', locale: 'en-US' } });
    await tick();
    expect(card('m').textContent).toContain('$9');
    expect(card('m').textContent).toContain('per month');
    expect(card('m').textContent).not.toContain('per year');
  });

  // Review fixes: each of these failed before its fix.
  test('ids come from the position, so ids that differ only in other scripts or punctuation never collide', () => {
    const tricky = [
      { id: 'базовый', name: 'Basic', price: 5, currency: 'USD' },
      { id: 'про', name: 'Pro', price: 9, currency: 'USD' },
      { id: 'pro', name: 'Team', price: 12, currency: 'USD' },
      { id: 'pro!', name: 'Team plus', price: 15, currency: 'USD' },
    ];
    const { container } = render(PricingTable, { props: { plans: tricky, name: 'plan', locale: 'en-US' } });
    const ids = [...container.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const name of ['Basic', 'Pro', 'Team', 'Team plus']) {
      expect(screen.getByRole('radio', { name })).toBeTruthy();
    }
  });

  test('an empty or false yearly value is no yearly price and saves nothing', async () => {
    const odd = [
      { id: 'a', name: 'Blank', price: { monthly: 10, yearly: '' }, currency: 'USD' },
      { id: 'b', name: 'Off', price: { monthly: 10, yearly: false }, currency: 'USD' },
    ];
    expect(yearlySaving(odd[0].price)).toBe(0);
    expect(yearlySaving(odd[1].price)).toBe(0);
    const { container } = render(PricingTable, { props: { plans: odd, period: 'yearly', locale: 'en-US' } });
    await tick();
    expect(screen.queryByRole('group', { name: 'Billing period' })).toBeNull();
    expect(container.textContent).not.toContain('Save');
    expect(card('a').textContent).toContain('$10');
    expect(card('a').textContent).toContain('per month');
  });

  test('a saving is never overstated: rounded down, and none for a free year or a whole saving', () => {
    expect(yearlySaving({ monthly: 10, yearly: 100 })).toBe(16);
    expect(yearlySaving({ monthly: 100, yearly: 5 })).toBe(99);
    expect(yearlySaving({ monthly: 10, yearly: 0 })).toBe(0);
    // Close to everything is still said as it is, never as a whole saving.
    expect(yearlySaving({ monthly: 1000, yearly: 0.01 })).toBe(99);
  });

  test('numeric strings are amounts everywhere: formatted, with the period word', async () => {
    const strings = [
      { id: 's', name: 'Strings', price: { monthly: '10', yearly: '96' }, currency: 'USD' },
      { id: 't', name: 'Flat', price: '8', currency: 'USD' },
      { id: 'w', name: 'Word', price: 'Custom' },
    ];
    expect(yearlySaving(strings[0].price)).toBe(20);
    render(PricingTable, { props: { plans: strings, period: 'yearly', locale: 'en-US' } });
    await tick();
    expect(card('s').textContent).toContain('$96');
    expect(card('s').textContent).toContain('per year');
    expect(card('t').textContent).toContain('$8');
    expect(card('t').textContent).toContain('per month');
    expect(card('w').textContent).toContain('Custom');
    expect(card('w').textContent).not.toContain('per');
  });

  test('a group heading inside the body heads its rows', () => {
    render(PricingTable, { props: { plans: plans.slice(0, 3), features } });
    const group = screen.getByRole('table').querySelector('tbody th[colspan]');
    expect(group.textContent).toBe('Writing');
    expect(group.getAttribute('scope')).toBe('rowgroup');
  });

  test('on a phone, rows with the same label in different groups stay apart under their group names', () => {
    const twice = [
      { group: 'Writing', label: 'History', values: { free: false, pro: '30 days' } },
      { group: 'Sharing', label: 'History', values: { free: true, pro: '1 year' } },
    ];
    render(PricingTable, { props: { plans: plans.slice(0, 2), features: twice } });
    const phone = card('pro').querySelector('.sm\\:hidden');
    const text = phone.textContent.replace(/\s+/g, ' ');
    expect(text.indexOf('Writing')).toBeGreaterThan(-1);
    expect(text.indexOf('Sharing')).toBeGreaterThan(text.indexOf('30 days'));
    expect(text.indexOf('1 year')).toBeGreaterThan(text.indexOf('Sharing'));
  });

  test('only decimal strings are amounts: hex, exponents and words are not', async () => {
    expect(yearlySaving({ monthly: '0x10', yearly: 96 })).toBe(0);
    expect(yearlySaving({ monthly: ' 10 ', yearly: '96.00' })).toBe(20);
    render(PricingTable, {
      props: {
        plans: [
          { id: 'h', name: 'Hex', price: '0x10', currency: 'USD' },
          { id: 'e', name: 'Exp', price: '1e3', currency: 'USD' },
        ],
        locale: 'en-US',
      },
    });
    await tick();
    expect(card('h').textContent).toContain('0x10');
    expect(card('h').textContent).not.toContain('$16');
    expect(card('e').textContent).not.toContain('$1,000');
  });

  test('no switch when no plan has a yearly price', () => {
    render(PricingTable, { props: { plans: [plans[0], plans[3]] } });
    expect(screen.queryByRole('group', { name: 'Billing period' })).toBeNull();
  });

  test('the highlighted plan carries a word, not only a heavier frame', () => {
    render(PricingTable, { props: { plans, recommendedLabel: 'Best value' } });
    expect(within(card('pro')).getByText('Best value')).toBeTruthy();
    expect(within(card('free')).queryByText('Best value')).toBeNull();
  });

  test('the plans are a named list with a heading each, and a link click selects', async () => {
    const { component } = render(PricingTable, { props: { plans, label: 'Our plans', headingLevel: 2 } });
    const select = vi.fn();
    component.$on('select', select);
    const list = screen.getByRole('list', { name: 'Our plans' });
    expect(list.querySelectorAll(':scope > [role="listitem"]')).toHaveLength(4);
    expect(screen.getByRole('heading', { level: 2, name: 'Pro' })).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Try Pro' });
    expect(link.getAttribute('href')).toBe('#pro');
    await fireEvent.click(link);
    expect(select.mock.calls[0][0].detail).toMatchObject({ plan: { id: 'pro' }, period: 'monthly' });
  });

  test('with a name the plans are a radio group that sends the choice', async () => {
    const { component } = render(PricingTable, { props: { plans, name: 'plan', label: 'Choose a plan' } });
    const select = vi.fn();
    component.$on('select', select);
    expect(screen.getByRole('group', { name: 'Choose a plan' })).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    const pro = screen.getByRole('radio', { name: 'Pro' });
    expect(pro.getAttribute('name')).toBe('plan');
    expect(pro.value).toBe('pro');
    await fireEvent.click(pro);
    await tick();
    expect(pro.checked).toBe(true);
    expect(select.mock.calls[0][0].detail.plan.id).toBe('pro');
    expect(within(card('pro')).getByText('Selected')).toBeTruthy();
    // The radio is described by its price, so the choice is heard with what it costs.
    const price = document.getElementById(pro.getAttribute('aria-describedby'));
    expect(price.textContent).toContain('10');
  });

  test('the comparison speaks its marks and keeps row headers and groups', () => {
    render(PricingTable, { props: { plans: plans.slice(0, 3), features, locale: 'en-US' } });
    const table = screen.getByRole('table', { name: 'Compare plans' });
    expect(
      within(table.querySelector('thead'))
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent.trim()),
    ).toEqual(['Feature', 'Free', 'Pro', 'Team']);
    const offline = within(table).getByRole('rowheader', { name: 'Offline mode' }).closest('tr');
    const cells = within(offline).getAllByRole('cell');
    expect(cells[0].textContent).toContain('Not included');
    expect(cells[1].textContent).toContain('Included');
    const history = within(table).getByRole('rowheader', { name: 'History' }).closest('tr');
    expect(within(history).getAllByRole('cell')[1].querySelector('bdi').textContent).toBe('30 days');
    expect(within(table).getByRole('rowheader', { name: 'Sharing' }).getAttribute('scope')).toBe('rowgroup');
  });

  test('on a phone each plan lists the comparison instead of the table', () => {
    render(PricingTable, { props: { plans: plans.slice(0, 3), features } });
    const phoneList = card('team').querySelector('.sm\\:hidden');
    expect(phoneList.className).toContain('sm:hidden');
    expect(phoneList.textContent).toContain('1 year');
    // The marks are words there too, not only a tick and a dash.
    const offline = [...phoneList.querySelectorAll('div')].find((row) => row.textContent.includes('Offline mode'));
    expect(offline.textContent).toContain('Included');
    const freeOffline = [...card('free').querySelectorAll('dl div')].find((row) => row.textContent.includes('Offline'));
    expect(freeOffline.textContent).toContain('Not included');
    expect(screen.getByRole('table').closest('div').className).toContain('hidden sm:block');
  });

  test('the comparison header sticks under the offset the host gives', () => {
    render(PricingTable, { props: { plans: plans.slice(0, 3), features, stickyOffset: '4rem' } });
    for (const header of screen.getAllByRole('columnheader').slice(0, 4)) {
      expect(header.getAttribute('style')).toContain('top: 4rem');
    }
  });

  test('prices, savings and labels follow a new locale and new words at once', async () => {
    const fresh = render(PricingTable, {
      props: { plans, locale: 'de-DE', period: 'yearly', perYearLabel: 'pro Jahr' },
    });
    await tick();
    const expected = fresh.container.innerHTML.replace(/ui-[a-z-]+-\d+(-[a-z0-9-]+)?/g, 'ID');
    cleanup();
    const switched = render(PricingTable, { props: { plans, locale: 'en-US', period: 'yearly' } });
    await tick();
    const before = switched.container.innerHTML.replace(/ui-[a-z-]+-\d+(-[a-z0-9-]+)?/g, 'ID');
    switched.component.$set({ locale: 'de-DE', perYearLabel: 'pro Jahr' });
    await tick();
    await tick();
    const after = switched.container.innerHTML.replace(/ui-[a-z-]+-\d+(-[a-z0-9-]+)?/g, 'ID');
    expect(before).not.toBe(expected);
    expect(after).toBe(expected);
  });

  test('a saving keeps its order in right-to-left text', async () => {
    render(DirHarness, { props: { component: PricingTable, props: { plans, period: 'yearly' } } });
    await tick();
    expect([...card('pro').querySelectorAll('bdi')].map((node) => node.textContent)).toContain('Save 20%');
  });
});

describe('Testimonial', () => {
  test('is a figure: the quote, then who said it, with the picture not read twice', () => {
    const { container } = render(Testimonial, {
      props: { quote: 'It just works.', name: 'Ada Byron', role: 'Engineer', company: 'Northfield' },
    });
    const figure = container.querySelector('figure');
    expect(figure.querySelector('blockquote').textContent.trim()).toBe('It just works.');
    const caption = figure.querySelector('figcaption');
    expect(caption.textContent).toContain('Ada Byron');
    expect(caption.textContent).toContain('Engineer, Northfield');
    expect(caption.querySelector('[aria-hidden="true"] [role="img"], [aria-hidden="true"] img')).toBeTruthy();
  });

  test('a rating is read-only and spoken', () => {
    render(Testimonial, { props: { quote: 'Good.', name: 'Grace', rating: 4, ratingLabel: (s, m) => `${s} of ${m}` } });
    expect(screen.getByRole('img', { name: '4 of 5' })).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  test('a half-star rating is drawn and spoken as it is, not rounded up', () => {
    render(Testimonial, { props: { quote: 'Fine.', name: 'Alan', rating: 4.5 } });
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5' })).toBeTruthy();
  });

  test('an empty or unreadable rating draws no stars and says nothing', () => {
    for (const rating of ['', Number.NaN, 'many']) {
      const { container } = render(Testimonial, { props: { quote: 'Hm.', name: 'Ada', rating } });
      expect(container.querySelector('[role="img"][aria-label^="Rated"]')).toBeNull();
      cleanup();
    }
    render(Testimonial, { props: { quote: 'Fine.', name: 'Ada', rating: '4' } });
    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeTruthy();
  });

  test('without a name or source there is no caption', () => {
    const { container } = render(Testimonial, { props: { quote: 'Anonymous praise.' } });
    expect(container.querySelector('figcaption')).toBeNull();
  });
});

describe('Testimonials', () => {
  const items = [
    { id: 'a', quote: 'One', name: 'Ada' },
    { id: 'b', quote: 'Two', name: 'Grace' },
    { id: 'c', quote: 'Three', name: 'Alan' },
  ];

  test('as a grid, a named list of figures', () => {
    render(Testimonials, { props: { items, label: 'Praise' } });
    const list = screen.getByRole('list', { name: 'Praise' });
    expect(within(list).getAllByRole('figure')).toHaveLength(3);
  });

  test('as a carousel, the kit carousel with its named controls', () => {
    render(Testimonials, { props: { items, layout: 'carousel', label: 'Praise', nextLabel: 'Next one' } });
    expect(screen.getByRole('region', { name: 'Praise' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next one' })).toBeTruthy();
    expect(screen.getAllByRole('figure')).toHaveLength(3);
  });
});

describe('display type', () => {
  test('three display steps grow between a rem floor and a rem ceiling', () => {
    const tokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf-8');
    for (const step of ['sm', 'md', 'lg']) {
      const match = tokens.match(new RegExp(`--ui-text-display-${step}: clamp\\(([\\d.]+)rem, [^,]+, ([\\d.]+)rem\\)`));
      expect(match, step).toBeTruthy();
      expect(Number(match[2])).toBeGreaterThan(Number(match[1]));
    }
  });

  test('the preset names them with tighter leading', async () => {
    const preset = (await import('../src/tailwind-preset.js')).default;
    const sizes = preset.theme.extend.fontSize;
    expect(sizes['display-lg'][0]).toBe('var(--ui-text-display-lg)');
    expect(Number(sizes['display-lg'][1].lineHeight)).toBeLessThan(1.2);
  });
});
