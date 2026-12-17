import { f7ready } from 'framework7-svelte/shared/f7.js';

/**
 * Keyboard and accessibility glue for Framework7 Svelte controls.
 *
 * Safari and macOS WebKit leave buttons and links out of the Tab order unless they set `tabindex`, so every control
 * Keychain draws sets it. Framework7 draws toolbar actions and list rows as links; Keychain gives them the button
 * role, which also needs Space.
 */

/** Space activates a link that has the button role, as it does a button. Enter already activates a link. */
export function space(event) {
  if (event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) event.currentTarget.click();
}

/** Enter and Space choose an element that has the button role but is neither a button nor a link. */
export function activate(event, choose) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) choose();
}

/**
 * An attachment for a Framework7 Svelte component that spreads its props onto a wrapper and draws its control
 * inside it (ListItem's link, ListInput's input): sets the control's attributes and listeners. It runs again when
 * the attributes change.
 */
export function inner(selector, attributes, listeners = {}) {
  return wrapper => {
    const control = wrapper.querySelector(selector);
    if (!control) return undefined;
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null || value === false) control.removeAttribute(name);
      else control.setAttribute(name, String(value));
    }
    for (const [type, listener] of Object.entries(listeners)) control.addEventListener(type, listener);
    return () => {
      for (const [type, listener] of Object.entries(listeners)) control.removeEventListener(type, listener);
    };
  };
}

/** A list row drawn as a Framework7 link: a button in the Tab order that Enter and Space choose. */
export function row(attributes, choose) {
  return inner('.item-link', { role: 'button', tabindex: '0', ...attributes }, {
    click: event => { event.preventDefault(); choose(); },
    keydown: space,
  });
}

/**
 * An attachment for a pane: its large title collapses into the bar as the pane scrolls, and the small title it
 * collapses into stays centred between the bar's buttons. Framework7's router sets both up for the pages it routes.
 * Keychain's panes sit side by side without a router, and their widths and buttons change with the breakpoints, so
 * each pane asks for them and sizes its bar again whenever the bar, its title or its buttons change.
 */
export function collapsingTitle(pane) {
  let page;
  let sizeObserver;
  let childObserver;
  f7ready(f7 => {
    page = pane.isConnected ? pane.querySelector(':scope > .page') : null;
    const navbar = page?.querySelector(':scope > .navbar-large');
    const bar = navbar?.querySelector(':scope > .navbar-inner');
    if (!bar) return;
    if (!page.f7DetachNavbarScrollHandlers) f7.navbar.initNavbarOnScroll(page, navbar, false, true, false);
    sizeObserver = new ResizeObserver(() => f7.navbar.size(navbar));
    const observe = () => {
      sizeObserver.disconnect();
      for (const part of [bar, ...bar.children]) sizeObserver.observe(part);
    };
    childObserver = new MutationObserver(observe);
    childObserver.observe(bar, { childList: true });
    observe();
  });
  return () => {
    page?.f7DetachNavbarScrollHandlers?.();
    sizeObserver?.disconnect();
    childObserver?.disconnect();
  };
}

const moving = new WeakMap();

/**
 * Open or close a Framework7 modal (Popup, Actions, Popover or Dialog) to match the app's state; `openArgs` go before
 * `animate`, such as a Popover's target. Opening and dismissing in quick succession always settles:
 *
 * - Framework7 finishes opening or closing on the modal's transitionend, which an interrupted transition may never
 *   send. A change that arrives while the modal is still moving completes without animation.
 * - The iOS Popover takes `modal-in` away as it opens and adds it back a frame later, even if it has closed since.
 *   Framework7 closes only a modal that has the class and opens only one that lacks it, so the app's state (the
 *   instance's `opened`) decides, and the class is put right around that late frame.
 */
export function showModal(instance, open, ...openArgs) {
  if (!instance || open === !!instance.opened) return;
  const { classList } = instance.el;
  const animate = !moving.has(instance);
  if (animate) {
    // A token for this transition: a late opened or closed event from an earlier one leaves a newer entry alone.
    const token = {};
    moving.set(instance, token);
    instance.once('opened closed', () => {
      if (moving.get(instance) === token) moving.delete(instance);
    });
  } else {
    moving.delete(instance);
  }
  if (open) {
    classList.remove('modal-in');
    instance.open(...openArgs, animate);
  } else {
    classList.add('modal-in');
    instance.close(animate);
    requestAnimationFrame(() => {
      if (!instance.opened) classList.remove('modal-in');
    });
  }
}
