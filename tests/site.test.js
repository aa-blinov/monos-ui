import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import AnnouncementBar from '../src/components/AnnouncementBar.svelte';
import CookieConsent from '../src/components/CookieConsent.svelte';
import NavigationMenu from '../src/components/NavigationMenu.svelte';
import SiteFooter from '../src/components/SiteFooter.svelte';
import DirHarness from './fixtures/DirHarness.svelte';

// Not every test DOM has localStorage (vitest 3's jsdom does not), so each test gets one in memory.
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
});

// With cookies blocked or in a sandboxed frame, reading localStorage itself throws.
async function withBlockedStorage(run) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    },
  });
  try {
    await run();
  } finally {
    Object.defineProperty(globalThis, 'localStorage', descriptor);
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function settle() {
  for (let i = 0; i < 4; i += 1) await tick();
}

const items = [
  {
    label: 'Product',
    columns: [
      {
        heading: 'Write',
        links: [
          { label: 'Notes', href: '/notes' },
          { label: 'Boards', href: '/boards' },
        ],
      },
      { heading: 'Share', links: [{ label: 'Spaces', href: '/spaces' }] },
    ],
  },
  {
    label: 'Resources',
    children: [
      { label: 'Guides', href: '/guides' },
      { label: 'Status', href: '/status' },
    ],
  },
  { label: 'Pricing', href: '/pricing' },
];

describe('NavigationMenu', () => {
  const button = (name) => within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name });

  test('groups are disclosure buttons, links stay links, and the current page is marked', () => {
    render(NavigationMenu, { items, current: '/pricing' });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).queryByRole('menu')).toBeNull();
    expect(button('Product').getAttribute('aria-expanded')).toBe('false');
    expect(within(nav).getByRole('link', { name: 'Pricing' }).getAttribute('aria-current')).toBe('page');
  });

  test('a click opens the panel it controls, and a second click closes it', async () => {
    render(NavigationMenu, { items });
    await fireEvent.click(button('Resources'));
    await settle();
    const panel = document.getElementById(button('Resources').getAttribute('aria-controls'));
    expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
    expect(within(panel).getByRole('link', { name: 'Guides' })).toBeTruthy();
    await fireEvent.click(button('Resources'));
    await settle();
    expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
  });

  test('Down opens a group at its first link, the arrows move through it, Escape returns to the button', async () => {
    render(NavigationMenu, { items });
    button('Product').focus();
    await fireEvent.keyDown(button('Product'), { key: 'ArrowDown' });
    await settle();
    expect(document.activeElement.textContent).toContain('Notes');
    await fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toContain('Boards');
    await fireEvent.keyDown(document.activeElement, { key: 'End' });
    expect(document.activeElement.textContent).toContain('Spaces');
    await fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await settle();
    expect(document.activeElement).toBe(button('Product'));
    expect(button('Product').getAttribute('aria-expanded')).toBe('false');
  });

  test('Left and Right move between the top items, following the reading direction', async () => {
    render(NavigationMenu, { items });
    button('Product').focus();
    await fireEvent.keyDown(button('Product'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(button('Resources'));
    await fireEvent.keyDown(document.activeElement, { key: 'End' });
    expect(document.activeElement.textContent).toBe('Pricing');
    cleanup();
    render(DirHarness, { props: { component: NavigationMenu, props: { items } } });
    button('Product').focus();
    await fireEvent.keyDown(button('Product'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(button('Resources'));
  });

  test('focus that leaves an open group closes it, and so does a press outside', async () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    render(NavigationMenu, { items });
    await fireEvent.click(button('Resources'));
    await settle();
    await fireEvent.focusOut(button('Resources'), { relatedTarget: outside });
    await settle();
    expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(button('Resources'));
    await settle();
    await fireEvent.pointerDown(outside);
    await settle();
    expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
    outside.remove();
  });

  describe('with a mouse', () => {
    let original;
    beforeEach(() => {
      original = window.matchMedia;
      window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    });
    afterEach(() => {
      window.matchMedia = original;
    });

    test('a hover opens a group after a pause, and a click on it then keeps it open', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      const item = button('Resources').closest('li');
      await fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
      vi.advanceTimersByTime(150);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
      await fireEvent.click(button('Resources'));
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
      // Pinned by the click, it no longer closes when the pointer leaves.
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(1000);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
    });

    test('a group opened by a click stays open while the pointer crosses a plain link', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      await fireEvent.click(button('Resources'));
      await settle();
      await fireEvent.pointerEnter(screen.getByRole('link', { name: 'Pricing' }).closest('li'), {
        pointerType: 'mouse',
      });
      vi.advanceTimersByTime(500);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
    });

    test('crossing the gap into a clicked-open panel does not unpin it', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      const item = button('Resources').closest('li');
      await fireEvent.click(button('Resources'));
      await settle();
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      await fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(500);
      await settle();
      // Still pinned: leaving does not close it, and the button still closes it.
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(1000);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
      await fireEvent.click(button('Resources'));
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
    });

    test('a hover-opened panel with keyboard focus inside stays open when the pointer leaves', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      const item = button('Resources').closest('li');
      await fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(150);
      await settle();
      const link = screen.getByRole('link', { name: 'Guides' });
      link.focus();
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(1000);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(link);
    });

    test('focus left on a group button does not keep a hover-opened group from closing', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      const resources = button('Resources');
      const item = resources.closest('li');
      // Repro A: open and close with clicks, focus stays on the button, then hover and leave.
      resources.focus();
      await fireEvent.click(resources);
      await settle();
      await fireEvent.click(resources);
      await settle();
      await fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(150);
      await settle();
      expect(resources.getAttribute('aria-expanded')).toBe('true');
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(1000);
      await settle();
      expect(resources.getAttribute('aria-expanded')).toBe('false');
      // Repro B: click open, hover another group, hover back, leave.
      await fireEvent.click(resources);
      await settle();
      await fireEvent.pointerEnter(button('Product').closest('li'), { pointerType: 'mouse' });
      vi.advanceTimersByTime(150);
      await settle();
      await fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(150);
      await settle();
      expect(resources.getAttribute('aria-expanded')).toBe('true');
      await fireEvent.pointerLeave(item, { pointerType: 'mouse' });
      vi.advanceTimersByTime(1000);
      await settle();
      expect(resources.getAttribute('aria-expanded')).toBe('false');
    });

    test('a touch does not open on hover', async () => {
      vi.useFakeTimers();
      render(NavigationMenu, { items, hoverDelay: 100 });
      await fireEvent.pointerEnter(button('Resources').closest('li'), { pointerType: 'touch' });
      vi.advanceTimersByTime(500);
      await settle();
      expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
    });
  });

  test('a dropdown that would cross the far edge opens toward the start instead', async () => {
    const rect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return this.id?.includes('-panel-')
        ? { left: 900, right: 1300, top: 40, bottom: 200, width: 400, height: 160 }
        : rect.call(this);
    };
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => 1024 });
    try {
      render(NavigationMenu, { items });
      await fireEvent.click(button('Resources'));
      await settle();
      const panel = document.getElementById(button('Resources').getAttribute('aria-controls'));
      expect(panel.className).toContain('end-0');
      expect(panel.className).not.toContain('start-0');
    } finally {
      HTMLElement.prototype.getBoundingClientRect = rect;
      delete document.documentElement.clientWidth;
    }
  });

  test('the menu button opens a drawer with the same tree, the current group already open', async () => {
    render(NavigationMenu, { items, current: '/boards' });
    await fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Menu' }),
    );
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Menu' });
    const product = within(dialog).getByRole('button', { name: 'Product' });
    expect(product.getAttribute('aria-expanded')).toBe('true');
    expect(within(dialog).getByRole('link', { name: 'Boards' }).getAttribute('aria-current')).toBe('page');
    const resources = within(dialog).getByRole('button', { name: 'Resources' });
    expect(document.getElementById(resources.getAttribute('aria-controls')).hidden).toBe(true);
    await fireEvent.click(resources);
    expect(document.getElementById(resources.getAttribute('aria-controls')).hidden).toBe(false);
  });

  test('following a link closes the group and says which link', async () => {
    const { component } = render(NavigationMenu, { items });
    const navigate = vi.fn();
    component.$on('navigate', navigate);
    await fireEvent.click(button('Resources'));
    await settle();
    const link = screen.getByRole('link', { name: 'Guides' });
    link.addEventListener('click', (event) => event.preventDefault());
    await fireEvent.click(link);
    await settle();
    expect(navigate.mock.calls[0][0].detail.link.href).toBe('/guides');
    expect(button('Resources').getAttribute('aria-expanded')).toBe('false');
  });

  test('a changed current page is marked again', async () => {
    const { component } = render(NavigationMenu, { items, current: '/pricing' });
    component.$set({ current: '/guides' });
    await settle();
    expect(screen.getByRole('link', { name: 'Pricing' }).getAttribute('aria-current')).toBeNull();
    expect(button('Resources').className).toContain('font-bold');
  });
});

describe('SiteFooter', () => {
  test('each column is a nav named by its heading, and the legal links have their own', () => {
    render(SiteFooter, {
      columns: [{ heading: 'Company', links: [{ label: 'About', href: '/about' }] }],
      legal: '© 2026 Monos',
      legalLinks: [{ label: 'Privacy', href: '/privacy' }],
      headingLevel: 3,
    });
    const company = screen.getByRole('navigation', { name: 'Company' });
    expect(within(company).getByRole('heading', { level: 3, name: 'Company' })).toBeTruthy();
    expect(
      within(screen.getByRole('navigation', { name: 'Legal' })).getByRole('link', { name: 'Privacy' }),
    ).toBeTruthy();
    expect(screen.getByRole('contentinfo').textContent).toContain('© 2026 Monos');
  });
});

describe('AnnouncementBar', () => {
  test('is a named region whose tone is said in words', () => {
    render(AnnouncementBar, { message: 'Boards sync offline.', tone: 'accent' });
    const region = screen.getByRole('region', { name: 'Announcement' });
    expect(region.textContent.replace(/\s+/g, ' ')).toContain('New: Boards sync offline.');
  });

  test('a dismissal is remembered for that id only', async () => {
    const first = render(AnnouncementBar, {
      message: 'One',
      dismissible: true,
      id: 'one',
      storageKey: 'bars',
    });
    const dismiss = vi.fn();
    first.component.$on('dismiss', dismiss);
    await fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
    await settle();
    expect(dismiss.mock.calls[0][0].detail).toEqual({ id: 'one' });
    expect(screen.queryByRole('region', { name: 'Announcement' })).toBeNull();
    expect(JSON.parse(localStorage.getItem('bars'))).toEqual(['one']);
    cleanup();
    render(AnnouncementBar, { message: 'One', dismissible: true, id: 'one', storageKey: 'bars' });
    expect(screen.queryByRole('region', { name: 'Announcement' })).toBeNull();
    cleanup();
    render(AnnouncementBar, { message: 'Two', dismissible: true, id: 'two', storageKey: 'bars' });
    expect(screen.getByRole('region', { name: 'Announcement' })).toBeTruthy();
  });

  test('storage that refuses to be read does not stop the bar', async () => {
    await withBlockedStorage(async () => {
      render(AnnouncementBar, { message: 'One', dismissible: true, id: 'one', storageKey: 'bars' });
      await settle();
      expect(screen.getByRole('region', { name: 'Announcement' })).toBeTruthy();
      await fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
      await settle();
      expect(screen.queryByRole('region', { name: 'Announcement' })).toBeNull();
    });
  });

  test('broken storage does not break the bar', async () => {
    localStorage.setItem('bars', '{not json');
    render(AnnouncementBar, { message: 'One', dismissible: true, id: 'one', storageKey: 'bars' });
    expect(screen.getByRole('region', { name: 'Announcement' })).toBeTruthy();
  });
});

describe('CookieConsent', () => {
  const region = () => screen.getByRole('region', { name: 'Cookies' });

  test('is a region, not a dialog, and leaves focus where it was', async () => {
    render(CookieConsent, {});
    await settle();
    expect(region()).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  test('accept and reject are one click each and look the same', async () => {
    const { component } = render(CookieConsent, { storageKey: 'consent' });
    const change = vi.fn();
    component.$on('change', change);
    const accept = within(region()).getByRole('button', { name: 'Accept all' });
    const reject = within(region()).getByRole('button', { name: 'Reject all' });
    expect(accept.className).toBe(reject.className);
    await fireEvent.click(reject);
    await settle();
    expect(change.mock.calls[0][0].detail).toEqual({
      method: 'reject',
      choices: { necessary: true, analytics: false, marketing: false },
    });
    expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull();
    expect(JSON.parse(localStorage.getItem('consent')).choices.analytics).toBe(false);
  });

  test('storage that refuses to be read does not stop the banner', async () => {
    await withBlockedStorage(async () => {
      render(CookieConsent, { storageKey: 'consent' });
      await settle();
      await fireEvent.click(within(region()).getByRole('button', { name: 'Accept all' }));
      await settle();
      expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull();
    });
  });

  test('a stored record without choices does not hide the banner for good', async () => {
    localStorage.setItem('consent', JSON.stringify({ choices: null }));
    render(CookieConsent, { storageKey: 'consent' });
    await settle();
    expect(region()).toBeTruthy();
    cleanup();
    localStorage.setItem('consent', JSON.stringify({ choices: ['analytics'] }));
    render(CookieConsent, { storageKey: 'consent' });
    await settle();
    expect(region()).toBeTruthy();
  });

  test('saving from the dialog gives focus back to what had it before the banner', async () => {
    const before = document.createElement('button');
    before.textContent = 'Read more';
    document.body.appendChild(before);
    render(CookieConsent, {});
    await settle();
    before.focus();
    const choose = within(region()).getByRole('button', { name: 'Choose' });
    choose.focus();
    await fireEvent.click(choose);
    await settle();
    await fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Cookie settings' })).getByRole('button', { name: 'Save choices' }),
    );
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull());
    await settle();
    expect(document.activeElement).toBe(before);
    before.remove();
  });

  test('without an earlier focus, a decision from the banner moves focus to main', async () => {
    const main = document.createElement('main');
    document.body.appendChild(main);
    render(CookieConsent, {});
    await settle();
    const accept = within(region()).getByRole('button', { name: 'Accept all' });
    accept.focus();
    await fireEvent.click(accept);
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull());
    await settle();
    expect(document.activeElement).toBe(main);
    main.remove();
  });

  test('an invalid returnFocus selector is skipped, not thrown', async () => {
    const before = document.createElement('button');
    before.textContent = 'Read more';
    document.body.appendChild(before);
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      render(CookieConsent, { returnFocus: '##bad' });
      await settle();
      before.focus();
      const accept = within(region()).getByRole('button', { name: 'Accept all' });
      accept.focus();
      await fireEvent.click(accept);
      await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull());
      await settle();
      await new Promise((resolve) => setTimeout(resolve));
      expect(unhandled).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(before);
    } finally {
      process.off('unhandledRejection', unhandled);
      before.remove();
    }
  });

  test('with no earlier focus and no main, focus goes to the first control on the page', async () => {
    const first = document.createElement('a');
    first.href = '#top';
    first.textContent = 'Skip to content';
    document.body.prepend(first);
    render(CookieConsent, {});
    await settle();
    const reject = within(region()).getByRole('button', { name: 'Reject all' });
    reject.focus();
    await fireEvent.click(reject);
    await vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull());
    await settle();
    expect(document.activeElement).toBe(first);
    first.remove();
  });

  test('a stored decision keeps the banner away on the next visit', () => {
    localStorage.setItem('consent', JSON.stringify({ choices: { necessary: true, analytics: true } }));
    render(CookieConsent, { storageKey: 'consent' });
    expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull();
  });

  test('Choose opens a switch per category, necessary locked on, and saves the choice', async () => {
    const { component } = render(CookieConsent, {});
    const change = vi.fn();
    component.$on('change', change);
    await fireEvent.click(within(region()).getByRole('button', { name: 'Choose' }));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Cookie settings' });
    const necessary = within(dialog).getByRole('switch', { name: 'Necessary' });
    expect(necessary.getAttribute('aria-checked')).toBe('true');
    expect(necessary.disabled).toBe(true);
    const analytics = within(dialog).getByRole('switch', { name: 'Analytics' });
    expect(analytics.getAttribute('aria-checked')).toBe('false');
    await fireEvent.click(analytics);
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Save choices' }));
    await settle();
    expect(change.mock.calls[0][0].detail).toEqual({
      method: 'save',
      choices: { necessary: true, analytics: true, marketing: false },
    });
  });

  test('openSettings reopens the choice later, starting from what was chosen', async () => {
    const { component } = render(CookieConsent, {});
    await fireEvent.click(within(region()).getByRole('button', { name: 'Accept all' }));
    await settle();
    component.openSettings();
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Cookie settings' });
    expect(within(dialog).getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe('true');
  });

  test('it announces itself politely once the page has loaded', async () => {
    vi.useFakeTimers();
    const { container } = render(CookieConsent, {});
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('');
    vi.advanceTimersByTime(400);
    await settle();
    expect(live.textContent).toContain('Cookies.');
    // Once decided, the words go, so nothing reads them again later.
    await fireEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    await settle();
    expect(live.textContent).toBe('');
  });
});
