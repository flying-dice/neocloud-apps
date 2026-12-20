// A colour as the kit names it (systemBlue, secondaryLabel) or a CSS colour, as a CSS value that follows light and dark.
export const colourVar = (name: string) =>
  name.startsWith('#') ? name : `var(--nc-color-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()})`;
