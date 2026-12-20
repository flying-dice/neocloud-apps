// The kit's text view as a form's multi-line field (SwiftUI's TextField with axis: .vertical): its text at the row's
// edges, with no container inset or line padding, so it lines up with the caption and the fields above it.
type TextView = HTMLElement & { textContainerInset?: unknown; textContainer?: { lineFragmentPadding: number } };

export function formTextView(view: TextView): void {
  view.textContainerInset = { top: 0, left: 0, bottom: 0, right: 0 };
  if (view.textContainer) view.textContainer.lineFragmentPadding = 0;
}

/** A switch row's state. Svelte reads an `on` attribute as an event handler (`on…`), so it is set as the property. */
export const switchOn = (on: boolean) => (row: HTMLElement & { on?: boolean }) => { row.on = on; };
