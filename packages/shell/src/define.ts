/** Defines a custom element once (a second copy of the shell on the page, or a hot reload, keeps the first). */
export function define(name: string, ctor: CustomElementConstructor) {
  if (!customElements.get(name)) customElements.define(name, ctor);
}
