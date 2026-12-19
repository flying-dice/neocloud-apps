/**
 * Svelte gives a custom element a value as a property when the element has one, so a kit attribute whose converter makes
 * an object (ui-button's `configuration`, a cell's `accessories`) would get the bare string. `{@attach attrs({ … })}`
 * sets them as attributes, as markup would; `undefined` or `null` removes one.
 */
export function attrs(values) {
  return element => {
    for (const [name, value] of Object.entries(values)) {
      if (value === undefined || value === null) element.removeAttribute(name);
      else element.setAttribute(name, String(value));
    }
  };
}
