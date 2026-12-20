import { tick } from 'svelte';
import { f7ready } from 'framework7-svelte/shared/f7.js';

// Finishing touches on the elements Framework7 draws: the attributes, roles and measurements its components leave to the
// app. Framework7 Svelte components put their extra props on their outer element, so the attachments here name the
// control inside, the one a person actually reaches, for assistive technology and the checks.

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

/** A ListItem's link: its label, current state and test id. */
export const rowLink = attributes => childAttributes(':scope > a.item-link', attributes);

/** An attachment that centres a pane's bar title again after what `read` reads changes (its title or buttons): the iOS
 *  bar measures its sides to centre the title, and Framework7 measures again only on resize and page changes. */
export const centredTitle = read => root => {
  read();
  void tick().then(() => {
    const navbar = root.querySelector('.navbar');
    if (navbar) f7ready(f7 => f7.navbar.size(navbar));
  });
};

/** Framework7 draws some buttons as plain spans or anchors (a Dialog's, a Toast's Undo): make one a button that the
 *  keyboard reaches and presses with Enter or Space. */
export function pressable(button) {
  button.setAttribute('role', 'button');
  button.tabIndex = 0;
  button.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    button.click();
  });
}
