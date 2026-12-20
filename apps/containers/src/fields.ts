// What the forms' kit text fields need from the app: their text kept in step with the state, and a test id on the field
// a person types into (inside the kit's element), so the UI spec can fill it.

type TextInput = HTMLElement & { text?: string; updateComplete?: Promise<unknown> };

/**
 * A text field's or text view's text and edits. The value is written into the field only while it isn't being edited:
 * writing it back on each keystroke would reset the field under the person's typing.
 */
export function edits(handler: (value: string) => void, value = '') {
  return (field: TextInput) => {
    if (!field.matches(':focus-within') && field.text !== value) field.text = value;
    const changed = (event: Event) => handler((event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? '');
    field.addEventListener('editingChanged', changed);
    // A text view tells its changes through its textarea's input events.
    const typed = () => handler(field.text ?? '');
    field.addEventListener('input', typed);
    return () => { field.removeEventListener('editingChanged', changed); field.removeEventListener('input', typed); };
  };
}

/** Puts `id` on the field's own input (or textarea), where typing goes. */
export function testid(id: string | undefined) {
  return (field: TextInput) => {
    if (!id) return;
    let cancelled = false;
    const mark = () => {
      const input = field.shadowRoot?.querySelector('input, textarea') as HTMLElement | null;
      if (input) input.dataset.testid = id;
      else if (!cancelled) requestAnimationFrame(mark);
    };
    (field.updateComplete ?? Promise.resolve()).then(mark);
    return () => { cancelled = true; };
  };
}

/**
 * A section takes a footer's spacing after it only as it updates itself, not when the section before it gains or loses
 * a footer (a problem appearing under a group): each section in the sheet is asked again when `key` changes. The kit's
 * sections could follow their neighbours themselves (a shared need).
 */
export function sections(key: string) {
  return (root: HTMLElement) => {
    key; // follows the problems
    requestAnimationFrame(() => root.querySelectorAll('nc-section').forEach(section => (section as HTMLElement & { requestUpdate?: () => void }).requestUpdate?.()));
  };
}
