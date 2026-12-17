/** Framework7's ListItem puts its own attributes on the <li>. This attachment sets attributes on the item's link, such
 *  as its test ID or state; `undefined` removes one. Use it as `{@attach itemLink({ ... })}`.
 *
 *  Framework7's iOS chevron is generated content inside the link, so the link is named by its title and described by
 *  its other lines. */
export function itemLink(attributes = {}) {
  return item => {
    const anchor = item.querySelector(':scope > a');
    if (!anchor) return;
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null) anchor.removeAttribute(name);
      else anchor.setAttribute(name, String(value));
    }
    const line = part => {
      const element = anchor.querySelector(`.item-${part}`);
      if (element) element.id ||= `${anchor.dataset.item ?? 'item'}-${part}`;
      return element?.id;
    };
    const title = line('title');
    if (title) anchor.setAttribute('aria-labelledby', title);
    const described = ['subtitle', 'text', 'after'].map(line).filter(Boolean);
    if (described.length) anchor.setAttribute('aria-describedby', described.join(' '));
    else anchor.removeAttribute('aria-describedby');
  };
}
