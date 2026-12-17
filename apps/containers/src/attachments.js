let nextItemId = 0;

/** Framework7's ListItem puts its own attributes on the <li>. This attachment sets attributes on the item's link, such
 *  as its state and test ID. `undefined` or `null` removes an attribute. Use it as `{@attach itemLink({ ... }, ...shown)}`.
 *
 *  Framework7's iOS chevron is generated content inside the link, and browsers read it as part of the link's name
 *  ("chevron_right"). Unless `aria-label` is given, the link is named by its title and described by its other lines;
 *  given `aria-describedby`, it is named by all its lines. Pass the values that add or remove those lines (`shown`) so
 *  the name and description follow them. */
export function itemLink(attributes = {}, ...shown) {
  return item => {
    const anchor = item.querySelector(':scope > a');
    if (!anchor) return;
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === null) anchor.removeAttribute(name);
      else anchor.setAttribute(name, String(value));
    }
    if ('aria-label' in attributes) return;
    anchor.dataset.item ||= String(++nextItemId);
    const id = part => {
      const element = anchor.querySelector(`.item-${part}`);
      if (!element) return undefined;
      element.id ||= `ct-item-${anchor.dataset.item}-${part}`;
      return element.id;
    };
    const title = id('title');
    const described = ['after', 'subtitle', 'text'].map(id).filter(Boolean);
    // A footer outside the title (a media list's) is its own line.
    const footer = anchor.querySelector('.item-footer');
    if (footer && !footer.closest('.item-title')) described.push(id('footer'));
    // Given its own description (a site's state), the link is named by all its lines.
    if ('aria-describedby' in attributes) {
      anchor.setAttribute('aria-labelledby', [title, ...described].filter(Boolean).join(' '));
      return;
    }
    if (title) anchor.setAttribute('aria-labelledby', title);
    if (described.length) anchor.setAttribute('aria-describedby', described.join(' '));
    else anchor.removeAttribute('aria-describedby');
  };
}

/** Name the field inside a Framework7 control (a Toggle, a ListInput), which the component draws without a name. */
export function namedInput(label) {
  return control => control.querySelector('input')?.setAttribute('aria-label', label);
}

/** Name and limit a Framework7 Searchbar's field, which the component draws without them. */
export function searchField({ label, maxLength }) {
  return form => {
    namedInput(label)(form);
    form.querySelector('input').maxLength = maxLength;
  };
}

/** Framework7's Button shows `disabled` with a class only: also disable the native button, so it leaves the Tab order
 *  and reports its state. */
export function nativeDisabled(disabled) {
  return button => { button.disabled = Boolean(disabled); };
}

/** The field inside a Framework7 ListInput carries its name, its validity and the reason it is refused, as the form
 *  sheets did before (story 011, decision 008). */
export function describedField(label, message, invalid = Boolean(message)) {
  return item => {
    const input = item.querySelector('input, textarea');
    if (!input) return;
    input.setAttribute('aria-label', label);
    input.setAttribute('aria-invalid', String(invalid));
    if (message) input.setAttribute('aria-description', message);
    else input.removeAttribute('aria-description');
  };
}

// The fields a form's submit would answer Return in. Enter on a Toggle's checkbox or a button does what that control does.
const singleLine = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** Return in a single-line field runs the sheet's action, as a form's submit did. */
export function submitOnEnter(run) {
  return event => {
    const { target } = event;
    if (event.key !== 'Enter' || target.localName !== 'input' || !singleLine.has(target.type) || event.isComposing) return;
    event.preventDefault();
    run();
  };
}
