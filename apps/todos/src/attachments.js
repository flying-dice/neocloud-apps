/**
 * Svelte attachments for the Framework7 controls whose markup Todos cannot pass attributes into.
 */
let nextId = 0;

/** Sets each attribute on the element; `undefined` or `null` removes it. */
function setAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null) element.removeAttribute(name);
    else element.setAttribute(name, String(value));
  }
}

/**
 * Framework7's ListItem puts its own attributes on the <li>. `itemLink` sets attributes on the item's link, such as its
 * role, name and test ID; `undefined` or `null` removes one. Use it as `{@attach itemLink({ ... })}`.
 *
 * Framework7's iOS chevron is generated content inside the link, and browsers read it as part of the link's name
 * ("chevron_right"). Unless `aria-label` is given, the link is named by its title and described by its other lines.
 */
export function itemLink(attributes = {}) {
  return item => {
    const anchor = item.querySelector(':scope > a, :scope > .item-link, :scope > .list-button');
    if (!anchor) return;
    setAttributes(anchor, attributes);
    if ('aria-label' in attributes) return;
    const id = element => {
      element.id ||= `td-item-${++nextId}`;
      return element.id;
    };
    const title = anchor.querySelector('.item-title');
    if (title) anchor.setAttribute('aria-labelledby', id(title));
    const described = [...anchor.querySelectorAll('.item-after, .item-subtitle, .item-text, .item-footer')]
      .filter(element => !title?.contains(element)).map(id);
    if (described.length) anchor.setAttribute('aria-describedby', described.join(' '));
    else anchor.removeAttribute('aria-describedby');
  };
}

/**
 * Framework7's ListInput puts its own attributes on the <li> and draws its label as text beside the field. `field` names
 * the field by that label, unless an `aria-label` is given, and sets attributes on it, such as its test ID. It also
 * reaches the checkbox inside a Toggle. Use it as `{@attach field({ ... })}`.
 */
export function field(attributes = {}) {
  return item => {
    const control = item.querySelector('input, textarea');
    const label = item.querySelector('.item-label');
    if (!control) return;
    if (label && !('aria-label' in attributes)) control.setAttribute('aria-labelledby', label.id ||= `td-label-${++nextId}`);
    setAttributes(control, attributes);
  };
}

/**
 * A ListItem's own `onclick` also lands on its <li>, so a click on the link would run it twice. `linkClick` runs
 * `handler(link)` once, for a click on the item's link. Use it as `{@attach linkClick(link => ...)}`.
 */
export function linkClick(handler) {
  return item => {
    const anchor = item.querySelector(':scope > a');
    if (!anchor) return undefined;
    const click = event => {
      event.preventDefault();
      handler(anchor);
    };
    anchor.addEventListener('click', click);
    return () => anchor.removeEventListener('click', click);
  };
}

/**
 * Framework7's ListInput and Input also put their event props on the <li> or wrapper, so an `input` handler passed to
 * them would run twice. `fieldEvents` listens on the field itself: `{@attach fieldEvents({ input: event => ... })}`.
 */
export function fieldEvents(handlers) {
  return item => {
    const control = item.querySelector('input, textarea');
    if (!control) return undefined;
    const entries = Object.entries(handlers);
    for (const [type, handler] of entries) control.addEventListener(type, handler);
    return () => { for (const [type, handler] of entries) control.removeEventListener(type, handler); };
  };
}
