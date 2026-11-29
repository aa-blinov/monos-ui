import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import {
  applyEdit,
  caretAfter,
  formatMasked,
  maskInputMode,
  maskPlaceholder,
  parseAmount,
  parseMask,
  readMasked,
  renderMasked,
} from '../src/mask.js';
import MaskedField from '../src/components/MaskedField.svelte';
import Price from '../src/components/Price.svelte';
import ProductCard from '../src/components/ProductCard.svelte';
import QuantityStepper from '../src/components/QuantityStepper.svelte';
import VariantPicker from '../src/components/VariantPicker.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

afterEach(() => cleanup());

const phone = parseMask('+7 (999) 999-99-99');

// One edit as the browser makes it: the field's text before and after.
function edit(state, after, inputType = 'insertText') {
  const result = applyEdit({ before: state.shown, after, raw: state.raw, tokens: phone, inputType });
  const shown = formatMasked(result.raw, phone);
  return { raw: result.raw, shown, caret: caretAfter(result.caret, phone, shown) };
}

describe('mask maths', () => {
  test('literals are written only once a slot after them is filled', () => {
    expect(formatMasked('', phone)).toBe('');
    expect(formatMasked('9', phone)).toBe('+7 (9');
    expect(formatMasked('916', phone)).toBe('+7 (916');
    expect(formatMasked('9161', phone)).toBe('+7 (916) 1');
    expect(formatMasked('9161234567', phone)).toBe('+7 (916) 123-45-67');
  });

  test('characters that do not fit are dropped, and extra ones cut', () => {
    expect(renderMasked('91a6x123456789', phone)).toEqual({ shown: '+7 (916) 123-45-67', raw: '9161234567' });
    const mixed = parseMask('aa-99');
    expect(formatMasked('ab12', mixed)).toBe('ab-12');
    expect(formatMasked('1ab2', mixed)).toBe('ab-2');
    expect(formatMasked('9', parseMask('\\9-9'))).toBe('9-9');
  });

  test('a paste reads against the mask, with or without the prefix', () => {
    expect(readMasked('+7 916 123-45-67', phone)).toBe('9161234567');
    expect(readMasked('79161234567', phone)).toBe('9161234567');
    expect(readMasked('(916) 1234567', phone)).toBe('9161234567');
  });

  test('typing a 7 first is a digit, not the prefix', () => {
    expect(edit({ raw: '', shown: '' }, '7')).toEqual({ raw: '7', shown: '+7 (7', caret: 5 });
  });

  test('deleting in the middle closes the gap and keeps the caret', () => {
    const after = edit(
      { raw: '9161234567', shown: '+7 (916) 123-45-67' },
      '+7 (916) 12-45-67',
      'deleteContentBackward',
    );
    expect(after).toEqual({ raw: '916124567', shown: '+7 (916) 124-56-7', caret: 11 });
  });

  test('Backspace over a separator removes the character before it', () => {
    const after = edit({ raw: '9161', shown: '+7 (916) 1' }, '+7 (916)1', 'deleteContentBackward');
    expect(after.raw).toBe('911');
    const forward = edit({ raw: '9161', shown: '+7 (916) 1' }, '+7 (9161', 'deleteContentForward');
    expect(forward.raw).toBe('916');
  });

  test('typing in the middle shifts the rest along', () => {
    const after = edit({ raw: '91612', shown: '+7 (916) 12' }, '+7 (9816) 12');
    expect(after).toEqual({ raw: '981612', shown: '+7 (981) 612', caret: 6 });
  });

  test('a paste over a selection replaces it', () => {
    const after = edit({ raw: '7', shown: '+7 (7' }, '+7 916 000-11-22', 'insertFromPaste');
    expect(after.raw).toBe('9160001122');
  });

  test('a placeholder and a keyboard follow from the mask', () => {
    expect(maskPlaceholder(phone)).toBe('+7 (___) ___-__-__');
    expect(maskInputMode(phone)).toBe('numeric');
    expect(maskInputMode(parseMask('aa-99'))).toBe('text');
  });

  test('an amount reads either decimal mark and grouping', () => {
    expect(parseAmount('1.234,5', ',')).toBe(1234.5);
    expect(parseAmount('1,234.5')).toBe(1234.5);
    expect(parseAmount('1,234')).toBe(1234);
    expect(parseAmount('1,234', ',')).toBe(1.234);
    expect(parseAmount('12,5')).toBe(12.5);
    expect(parseAmount('1 234 567')).toBe(1234567);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('')).toBeNull();
  });
});

describe('MaskedField', () => {
  async function type(field, text, inputType = 'insertText') {
    field.value = text;
    field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
    await tick();
  }

  test('shows the mask, keeps the raw value and sends it with a form', async () => {
    const { component, container } = render(MaskedField, {
      label: 'Phone',
      mask: '+7 (999) 999-99-99',
      name: 'phone',
    });
    const field = screen.getByLabelText('Phone');
    expect(field.getAttribute('placeholder')).toBe('+7 (___) ___-__-__');
    expect(field.getAttribute('inputmode')).toBe('numeric');
    expect(field.getAttribute('dir')).toBe('ltr');
    const input = vi.fn();
    component.$on('input', input);
    await type(field, '9');
    await type(field, '+7 (91');
    await type(field, '+7 (916');
    expect(field.value).toBe('+7 (916');
    expect(input.mock.calls.at(-1)[0].detail).toBe('916');
    expect(container.querySelector('input[type="hidden"][name="phone"]').value).toBe('916');
  });

  test('a letter typed into a digit slot leaves the field as it was', async () => {
    render(MaskedField, { label: 'Code', mask: '99-99', value: '12' });
    const field = screen.getByLabelText('Code');
    expect(field.value).toBe('12');
    await type(field, '12x');
    expect(field.value).toBe('12');
  });

  test('a value from the host is cut to what the mask holds', async () => {
    const { component } = render(MaskedField, { label: 'Expiry', mask: '99/99', value: '12a345' });
    await tick();
    expect(screen.getByLabelText('Expiry').value).toBe('12/34');
    component.$set({ value: '0' });
    await tick();
    expect(screen.getByLabelText('Expiry').value).toBe('0');
  });

  test('complete turns true once every slot is filled', async () => {
    const { component } = render(MaskedField, { label: 'Expiry', mask: '99/99' });
    const done = vi.fn();
    component.$on('complete', done);
    const field = screen.getByLabelText('Expiry');
    await type(field, '12/2');
    expect(done).not.toHaveBeenCalled();
    await type(field, '12/27');
    expect(done.mock.calls[0][0].detail).toBe('1227');
  });

  test('a currency field edits plain digits and shows money once it loses focus', async () => {
    const { component } = render(MaskedField, { label: 'Amount', currency: 'EUR', locale: 'de-DE', value: 1250.5 });
    const field = screen.getByLabelText('Amount');
    expect(field.value.replace(/\s/g, ' ')).toBe('1.250,50 €');
    expect(field.getAttribute('inputmode')).toBe('decimal');
    await fireEvent.focus(field);
    expect(field.value).toBe('1250,5');
    await type(field, '99,9');
    await fireEvent.blur(field);
    expect(field.value.replace(/\s/g, ' ')).toBe('99,90 €');
    const values = [];
    component.$on('change', (event) => values.push(event.detail));
    await fireEvent.focus(field);
    await type(field, 'abc');
    await fireEvent.blur(field);
    expect(values.at(-1)).toBeNull();
    expect(field.value).toBe('');
  });

  test('an error is announced through the field', () => {
    render(MaskedField, { label: 'Card', mask: '9999', error: 'Too short' });
    const field = screen.getByLabelText('Card');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(field.getAttribute('aria-describedby')).textContent).toBe('Too short');
  });
});

describe('Price', () => {
  test('formats with the locale and the currency', () => {
    const { container } = render(Price, { amount: 1299, currency: 'USD', locale: 'en-US' });
    expect(container.textContent.trim()).toBe('$1,299.00');
  });

  test('a sale says now and was, strikes the old price and shows the discount', () => {
    const { container } = render(Price, { amount: 75, compareAt: 100, currency: 'EUR', locale: 'en-IE' });
    expect(container.querySelector('s').textContent).toBe('was €100.00');
    expect(container.textContent).toContain('Now €75.00');
    expect(container.textContent).toContain('−25%');
    // Each amount is isolated from the surrounding direction.
    expect(container.querySelectorAll('bdi')).toHaveLength(3);
  });

  test('a compare price at or below the price is not a sale', () => {
    const { container } = render(Price, { amount: 75, compareAt: 70, currency: 'EUR', locale: 'en-IE' });
    expect(container.querySelector('s')).toBeNull();
    expect(container.textContent).not.toContain('Now');
  });

  test('an unknown currency still shows the number', () => {
    const { container } = render(Price, { amount: 5, currency: 'NOPE', locale: 'en-US' });
    expect(container.textContent.trim()).toBe('5.00');
  });

  test('the badge words and decimals come from the host', () => {
    const { container } = render(Price, {
      amount: 4990,
      compareAt: 5990,
      currency: 'RUB',
      locale: 'ru-RU',
      fractionDigits: 0,
      discountLabel: (percent) => `скидка ${percent}%`,
    });
    expect(container.textContent).toContain('скидка 17%');
    expect(container.textContent).not.toContain(',00');
  });
});

describe('ProductCard', () => {
  test('one link named by the product, with buttons that stay buttons', () => {
    render(ProductCard, {
      props: { title: 'Moss rings', href: '/p/moss', image: '/moss.jpg', price: 120, currency: 'EUR', locale: 'en-IE' },
    });
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe('Moss rings');
    expect(links[0].getAttribute('href')).toBe('/p/moss');
    expect(screen.getByRole('heading', { level: 3, name: 'Moss rings' })).toBeTruthy();
    const picture = document.querySelector('img');
    expect(picture.getAttribute('alt')).toBe('');
    expect(picture.getAttribute('loading')).toBe('lazy');
    expect(screen.getByText('€120.00')).toBeTruthy();
  });

  test('without a link the name is plain text', () => {
    render(ProductCard, { title: 'Notebook', headingLevel: 2 });
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Notebook' })).toBeTruthy();
  });

  test('a rating is spoken with its count', () => {
    render(ProductCard, { title: 'Print', rating: 4.5, ratingCount: 128 });
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5' })).toBeTruthy();
    expect(screen.getByText('128 reviews')).toBeTruthy();
  });

  test('the picture keeps its ratio before it loads, and a horizontal card drops it', async () => {
    const { component, container } = render(ProductCard, { title: 'Print', image: '/a.jpg', ratio: '4 / 3' });
    expect(container.querySelector('img').parentElement.style.aspectRatio).toBe('4 / 3');
    component.$set({ layout: 'horizontal' });
    await tick();
    expect(container.querySelector('img').parentElement.style.aspectRatio).toBe('');
  });
});

describe('QuantityStepper', () => {
  test('is a named spinbutton that steps and stops at its bounds', async () => {
    const { component } = render(QuantityStepper, { value: 1, min: 1, max: 3 });
    const change = vi.fn();
    component.$on('change', change);
    const field = screen.getByRole('spinbutton', { name: 'Quantity' });
    const minus = screen.getByRole('button', { name: 'Decrease quantity' });
    const plus = screen.getByRole('button', { name: 'Increase quantity' });
    expect(minus.disabled).toBe(true);
    expect(minus.tabIndex).toBe(-1);
    await fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.getAttribute('aria-valuenow')).toBe('2');
    await fireEvent.click(plus);
    expect(field.value).toBe('3');
    expect(plus.disabled).toBe(true);
    await fireEvent.keyDown(field, { key: 'Home' });
    expect(field.value).toBe('1');
    expect(change.mock.calls.map((call) => call[0].detail)).toEqual([2, 3, 1]);
  });

  test('typed digits are read on blur and held to the bounds', async () => {
    render(QuantityStepper, { value: 2, min: 1, max: 10, name: 'qty' });
    const field = screen.getByRole('spinbutton');
    field.value = '4x2';
    await fireEvent.input(field);
    expect(field.value).toBe('42');
    await fireEvent.blur(field);
    expect(field.value).toBe('10');
    expect(document.querySelector('input[name="qty"]').value).toBe('10');
  });

  test('the step keeps the count on its grid', async () => {
    render(QuantityStepper, { value: 6, min: 6, max: 60, step: 6 });
    const field = screen.getByRole('spinbutton');
    await fireEvent.keyDown(field, { key: 'PageUp' });
    expect(field.value).toBe('60');
    field.value = '13';
    await fireEvent.input(field);
    await fireEvent.keyDown(field, { key: 'Enter' });
    expect(field.value).toBe('12');
  });

  test('a visible label replaces the spoken one', () => {
    render(QuantityStepper, { label: 'Copies', showLabel: true });
    expect(screen.getByLabelText('Copies').getAttribute('aria-label')).toBeNull();
  });
});

describe('VariantPicker', () => {
  const sizes = [
    { value: 'xs', label: 'XS', available: false },
    { value: 's', label: 'S' },
    { value: 'm', label: 'M' },
  ];

  test('is a named radiogroup with one stop that says which option is unavailable', () => {
    render(VariantPicker, { label: 'Size', options: sizes, value: 'm' });
    const group = screen.getByRole('radiogroup', { name: 'Size' });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, -1, 0]);
    expect(radios[0].getAttribute('aria-disabled')).toBe('true');
    expect(radios[0].textContent).toContain('unavailable');
    expect(radios[2].getAttribute('aria-checked')).toBe('true');
    // The chosen name shows next to the label but is not read twice.
    expect(screen.getByText('M', { selector: 'span.normal-case' }).closest('[aria-hidden]')).toBeTruthy();
  });

  test('arrows choose as they go, and an unavailable option is reached but not chosen', async () => {
    const { component } = render(VariantPicker, { label: 'Size', options: sizes, value: 's', name: 'size' });
    const change = vi.fn();
    component.$on('change', change);
    const [xs, s, m] = screen.getAllByRole('radio');
    s.focus();
    await fireEvent.keyDown(s, { key: 'ArrowRight' });
    await tick();
    expect(m.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(m);
    await fireEvent.keyDown(m, { key: 'ArrowRight' });
    await tick();
    expect(document.activeElement).toBe(xs);
    expect(xs.getAttribute('aria-checked')).toBe('false');
    await fireEvent.keyDown(xs, { key: ' ' });
    await fireEvent.click(xs);
    expect(change.mock.calls.map((call) => call[0].detail)).toEqual(['m']);
    expect(document.querySelector('input[name="size"]').value).toBe('m');
  });

  test('in right-to-left text the left arrow moves forward', async () => {
    render(DirHarness, { props: { component: VariantPicker, props: { label: 'Size', options: sizes, value: 's' } } });
    const [, s, m] = screen.getAllByRole('radio');
    s.focus();
    await fireEvent.keyDown(s, { key: 'ArrowLeft' });
    await tick();
    expect(document.activeElement).toBe(m);
  });

  test('swatches carry the host colour and a spoken name', () => {
    render(VariantPicker, {
      label: 'Colour',
      options: [
        { value: 'moss', label: 'Moss', swatch: 'var(--moss)' },
        { value: 'sun', label: 'Sun', swatch: 'var(--sun)', available: false },
      ],
    });
    expect(screen.getByRole('radio', { name: 'Moss' })).toBeTruthy();
    const sun = screen.getByRole('radio', { name: 'Sun, unavailable' });
    expect(sun.querySelector('[style]').getAttribute('style')).toContain('var(--sun)');
    expect(sun.querySelector('svg')).toBeTruthy();
    // Nothing chosen yet: the first available option holds the stop.
    expect(screen.getByRole('radio', { name: 'Moss' }).tabIndex).toBe(0);
  });
});
