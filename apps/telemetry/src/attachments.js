/**
 * Svelte attachments for the Framework7 controls whose markup Telemetry cannot pass attributes into.
 */
let nextId = 0;

/** Sets each attribute on the element; `undefined`, `null` or `false` removes it. */
function setAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) element.removeAttribute(name);
    else element.setAttribute(name, String(value));
  }
}

/** A ListItem's link: its own <a>, or the item link Framework7 draws for `link`. */
const itemAnchor = item => item.querySelector(':scope > a, :scope > .item-link');

/**
 * Framework7's ListItem puts its own attributes on the <li>. `itemLink` sets attributes on the item's link, such as its
 * id, role, name and test ID. Framework7's iOS chevron is generated content inside the link, and browsers would read it
 * as part of the name ("chevron_right"), so unless `aria-label` is given the link is named by its title and described by
 * its other lines. Use it as `{@attach itemLink({ ... })}`.
 */
export function itemLink(attributes = {}) {
  return item => {
    const anchor = itemAnchor(item);
    if (!anchor) return;
    setAttributes(anchor, attributes);
    if ('aria-label' in attributes) return;
    const id = element => (element.id ||= `tl-item-${++nextId}`);
    const title = anchor.querySelector('.item-title');
    if (title) anchor.setAttribute('aria-labelledby', id(title));
    const described = [...anchor.querySelectorAll('.item-after, .item-subtitle, .item-text, .item-footer')].map(id);
    if (described.length) anchor.setAttribute('aria-describedby', described.join(' '));
    else anchor.removeAttribute('aria-describedby');
  };
}

/**
 * A ListItem's own `onclick` also lands on its <li>, so a click on the link would run it twice. `linkClick` runs
 * `handler(link)` once, for a click on the item's link, and keeps the "#" out of the address. Use it as
 * `{@attach linkClick(link => ...)}`.
 */
export function linkClick(handler) {
  return item => {
    const anchor = itemAnchor(item);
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
 * Framework7's ListInput puts its own attributes and change handlers on the <li> and draws its label as text beside the
 * field. `field` names the field by that label, sets attributes on it and listens there, so a change is handled once. Use it as `{@attach field({ ... }, value => ...)}`.
 */
export function field(attributes, onChange) {
  return item => {
    const control = item.querySelector('select, input, textarea');
    if (!control) return undefined;
    const label = item.querySelector('.item-label');
    if (label) control.setAttribute('aria-labelledby', label.id ||= `tl-label-${++nextId}`);
    setAttributes(control, attributes);
    const change = event => onChange?.(event.currentTarget.value);
    control.addEventListener('change', change);
    return () => control.removeEventListener('change', change);
  };
}

/**
 * Framework7's Searchbar puts its attributes on its form and draws its field unnamed. `searchField` names the field.
 * Use it as `{@attach searchField('Find a log')}`.
 */
export function searchField(label) {
  return form => {
    form.querySelector('input[type="search"]')?.setAttribute('aria-label', label);
  };
}

/** A row's attributes on its link: its id and test ID, and the open one marked beside the detail. */
export const rowLink = (compact, id, testid, current, data = {}) => itemLink({ id, 'data-testid': testid, role: 'button',
  'aria-current': !compact && current ? 'true' : undefined, ...data });
