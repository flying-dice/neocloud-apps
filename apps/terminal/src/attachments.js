/** Svelte attachments for the Framework7 controls whose markup Terminal cannot pass attributes into. */

/**
 * Framework7's ListItem puts its own attributes on the <li>. `itemLink` sets attributes on the item's link, such as its
 * role, name and test ID; `undefined` or `null` removes one. Use it as `{@attach itemLink({ ... })}`.
 */
export function itemLink(attributes = {}) {
  return item => {
    const anchor = item.querySelector(':scope > a, :scope > .item-link');
    if (!anchor) return;
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null) anchor.removeAttribute(name);
      else anchor.setAttribute(name, String(value));
    }
  };
}
