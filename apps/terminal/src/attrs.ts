/** Sets attributes the elements' Svelte typings don't list yet (nc-button's `configuration`): `{@attach attrs({ … })}`. */
export const attrs = (values: Record<string, string>) => (element: HTMLElement) => {
  for (const [name, value] of Object.entries(values)) element.setAttribute(name, value);
};
