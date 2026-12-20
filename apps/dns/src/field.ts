// A kit text field (nc-text-field) driven from the app's state: its text is written in only while it isn't being
// edited (writing it back on each keystroke would reset the field under the person's typing), and its edits, Return
// and leaving it are handed to the app.
export interface FieldHandlers {
  value: string;
  oninput?: (text: string) => void;
  onreturn?: () => void;
  onleave?: () => void;
}

type TextField = HTMLElement & { text?: string };

export const field = ({ value, oninput, onreturn, onleave }: FieldHandlers) => (element: HTMLElement) => {
  const input = element as TextField;
  if (!input.matches(':focus-within') && input.text !== value) input.text = value;
  const changed = (event: Event) => oninput?.((event as CustomEvent<{ text?: string }>).detail?.text ?? input.text ?? '');
  const returned = () => onreturn?.();
  const left = () => onleave?.();
  input.addEventListener('editingChanged', changed);
  input.addEventListener('primaryActionTriggered', returned);
  input.addEventListener('editingDidEnd', left);
  return () => {
    input.removeEventListener('editingChanged', changed);
    input.removeEventListener('primaryActionTriggered', returned);
    input.removeEventListener('editingDidEnd', left);
  };
};

/**
 * A switch row's state. Svelte reads an attribute named `on` as an event handler (on + the event's name), so nc-row's
 * `on` can't be written in markup: this sets the property instead, again whenever `on` changes.
 */
export const switchedOn = (on: boolean) => (row: HTMLElement) => {
  (row as HTMLElement & { on: boolean }).on = on;
  // A switch the person flipped shows the state again when a change is refused (the row's own `on` hasn't changed).
  const control = row.querySelector(':scope > nc-switch') as (HTMLElement & { isOn: boolean }) | null;
  if (control) control.isOn = on;
};
