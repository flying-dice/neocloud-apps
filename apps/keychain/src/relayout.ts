// Two places the shell lays out only when it draws, so a part the app adds later asks it to draw again. Both are shell
// gaps (reported): an nc-screen doesn't notice an nc-search added after it connected, and an nc-section doesn't notice
// a footer slotted into the section before it (the space after a footer is smaller than between sections).

type Drawn = HTMLElement & { requestUpdate?: () => void };

/** On an nc-search: its screen lays out the search field. */
export const searchArrived = (search: HTMLElement) => {
  const screen = search.parentElement as Drawn | null;
  screen?.requestUpdate?.();
  return () => queueMicrotask(() => screen?.requestUpdate?.());
};

/** On a section's slotted footer: the next section measures its space again. */
export const footerArrived = (footer: HTMLElement) => {
  const next = footer.parentElement?.nextElementSibling as Drawn | null | undefined;
  next?.requestUpdate?.();
  return () => queueMicrotask(() => next?.requestUpdate?.());
};
