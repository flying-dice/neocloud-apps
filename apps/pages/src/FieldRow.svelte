<script lang="ts">
  import type { NCKeyboardType, NCTextAutocapitalizationType } from '@neocloud/kit';

  /**
   * A value's name, then its field, as iOS 18 Settings' Other Network sheet lays them out: the name 92 pt wide on the
   * leading side, the field after it. The name turns red while the form's one sentence is about it (`warning`). The
   * shell has no such row; Pages' own, from kit atoms, as Assistants' Form.svelte (README).
   */
  let { label, value, placeholder = '', warning = false, keyboard = 'default', autocapitalize = 'none', autofocus = false, oninput }: {
    label: string; value: string; placeholder?: string; warning?: boolean; keyboard?: NCKeyboardType;
    autocapitalize?: NCTextAutocapitalizationType; autofocus?: boolean; oninput: (value: string) => void;
  } = $props();

  /** The field's text and edits. The value is written into the field only while it isn't being edited: writing it back
   *  on each keystroke would reset the field under the person's typing. */
  const edits = (field: HTMLElement & { text?: string }) => {
    $effect(() => { if (!field.matches(':focus-within') && field.text !== value) field.text = value; });
    const changed = (event: Event) => oninput((event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? '');
    field.addEventListener('editingChanged', changed);
    return () => field.removeEventListener('editingChanged', changed);
  };
</script>

<nc-row>
  <label class="field">
    <span class="label" class:warning>{label}</span>
    <nc-text-field border-style="none" accessibility-label={label} {placeholder} keyboard-type={keyboard} autocapitalization-type={autocapitalize}
      autocorrection-type={autocapitalize === 'words' ? 'default' : 'no'} spell-checking-type={autocapitalize === 'words' ? 'default' : 'no'}
      autofocus={autofocus || undefined} {@attach edits}></nc-text-field>
  </label>
</nc-row>

<style>
  .field { display: grid; grid-template-columns: 92px minmax(0, 1fr); align-items: center; gap: 12px; width: 100%; min-height: 44px; }
  .label { font: var(--nc-font-body); color: var(--nc-color-label); }
  /* The warning red, as the footer's (#D70015, 4.8:1 on light; #FF6961 on dark). Not light-dark(): the build rewrites it
     to depend on a color-scheme this stylesheet doesn't set, and the label stayed white (as Chats' ProfileHeader). */
  .label.warning { color: #d70015; }
  @media (prefers-color-scheme: dark) { .label.warning { color: #ff6961; } }
  nc-text-field { width: 100%; }
</style>
