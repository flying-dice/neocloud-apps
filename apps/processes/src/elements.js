// Finishing touches on the elements Framework7 draws: the attributes, roles and states its components leave to the app.
// Framework7 Svelte components put their extra props on their outer element, so the attachments here name the control
// inside, the one a person actually reaches, for assistive technology and the checks.

/** An attachment that sets attributes on the first element under the component's root matching selector. A null,
 *  undefined or false value removes the attribute. */
export const childAttributes = (selector, attributes) => root => {
  const child = root.querySelector(selector);
  if (!child) return;
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) child.removeAttribute(name);
    else child.setAttribute(name, String(value));
  }
};

/** A ListItem's link: its label, current state, test id and place in the Tab order. */
export const rowLink = attributes => childAttributes(':scope > a.item-link', { tabindex: 0, ...attributes });

/** A Framework7 Button drawn as a <button> marks itself disabled only with a class. Make it a disabled button as well,
 *  so the keyboard skips it and assistive technology announces it, and so no tap gets through. */
export const disabledWhen = disabled => button => {
  button.disabled = !!disabled;
  button.tabIndex = disabled ? -1 : 0;
};

/** Framework7 draws some controls as plain spans or anchors (a Dialog's buttons, the Searchbar's Clear): make one a
 *  button that the keyboard reaches and presses with Enter or Space. */
export function pressable(button, label) {
  button.setAttribute('role', 'button');
  if (label) button.setAttribute('aria-label', label);
  button.tabIndex = 0;
  button.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    button.click();
  });
}
