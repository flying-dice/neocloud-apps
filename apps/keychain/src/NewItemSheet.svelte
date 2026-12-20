<script lang="ts">
  import { WORDS, canAdd, type Draft } from './keychain.ts';
  import { app, cancelSheet, edit, save, sheetGone } from './store.svelte.ts';

  // New Item (stories 006–008, 013), as iOS 18 Passwords' New Password: a sheet with Cancel and Save in its bar, Save
  // unavailable until it can be used, each field's label leading its row and the value at the trailing edge, the first
  // field focused with the keyboard up (rule 16), and one sentence beneath. Cancel with something typed asks first, as
  // Contacts' New Contact does (story 008); so does a swipe down. While the keychain answers, nothing can be changed.
  const sheet = $derived(app.sheet!);
  const fields: { id: keyof Draft; label: string; placeholder: string; secure?: boolean; keyboard?: string }[] = [
    { id: 'service', label: 'Service', placeholder: 'example.com', keyboard: 'URL' },
    { id: 'account', label: 'Account', placeholder: 'name', keyboard: 'emailAddress' },
    { id: 'password', label: 'Password', placeholder: 'Optional', secure: true },
  ];
  const inputs: Record<string, HTMLElement & { text?: string; focus(): void }> = {};

  /** A field's text and edits; Return moves to the next field, and in the last one saves. */
  const field = (id: keyof Draft, index: number, label: string) => (element: HTMLElement & { text?: string; focus(): void; updateComplete?: Promise<unknown>; inputElement?: HTMLInputElement | null }) => {
    inputs[id] = element;
    element.text = sheet.draft[id];
    // The field's name on its input alone (as a native field's), so a label finds the input, not its wrapper.
    void element.updateComplete?.then(() => element.inputElement?.setAttribute('aria-label', label));
    const changed = (event: Event) => edit(id, (event as CustomEvent<{ text?: string }>).detail?.text ?? element.text ?? '');
    const returned = () => { const next = fields[index + 1]; if (next) inputs[next.id]?.focus(); else void save(); };
    element.addEventListener('editingChanged', changed);
    element.addEventListener('primaryActionTriggered', returned);
    return () => { element.removeEventListener('editingChanged', changed); element.removeEventListener('primaryActionTriggered', returned); };
  };
  let cancelItem: HTMLElement | undefined = $state();
  /** The spinner standing in for Save while the keychain answers. */
  const spinner = (item: HTMLElement & { customView?: HTMLElement | null }) => {
    const view = document.createElement('span');
    view.setAttribute('role', 'progressbar');
    view.setAttribute('aria-label', 'Saving');
    view.className = 'saving';
    // As tall as the spinner: an inline box would take the font's line height instead.
    view.style.display = 'inline-flex';
    view.append(document.createElement('nc-activity-indicator-view'));
    (view.firstElementChild as HTMLElement & { animating?: boolean }).animating = true;
    item.customView = view;
    return () => { item.customView = null; };
  };
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape' && !app.alert && !event.defaultPrevented) { event.preventDefault(); cancelSheet(cancelItem ?? null); } }} />

<nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="new-item"
  is-modal-in-presentation={(sheet.adding || !!(sheet.draft.service || sheet.draft.account || sheet.draft.password)) || undefined}
  ondidAttemptToDismiss={() => cancelSheet(cancelItem ?? null)} ondidDismiss={sheetGone}>
  <nc-stack>
    <nc-screen title="New Item">
      <nc-bar-item bind:this={cancelItem} system-item="cancel" placement="leading" data-testid="add-cancel"
        disabled={sheet.adding || undefined} onclick={() => cancelSheet(cancelItem ?? null)}></nc-bar-item>
      {#if sheet.adding}
        <nc-bar-item data-testid="add-saving" {@attach spinner}></nc-bar-item>
      {:else}
        <nc-bar-item system-item="save" prominent data-testid="add-save" disabled={!canAdd(sheet.draft) || undefined} onclick={save}></nc-bar-item>
      {/if}
      <nc-list>
        <nc-section>
          {#each fields as row, index (row.id)}
            <nc-row selectable="false">
              <span class="row">
                <span class="label" class:disabled={sheet.adding}>{row.label}</span>
                <!-- svelte-ignore a11y_autofocus -->
                <nc-text-field class="input" border-style="none" text-alignment="right" placeholder={row.placeholder}
                  is-secure-text-entry={row.secure || undefined} keyboard-type={row.keyboard}
                  autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no" return-key-type={index < 2 ? 'next' : 'done'}
                  is-enabled={!sheet.adding} autofocus={index === 0 || undefined} data-testid={'field-' + row.id} {@attach field(row.id, index, row.label)}></nc-text-field>
              </span>
            </nc-row>
          {/each}
          <!-- One sentence: the keychain at work, a refusal, or how to list an item the keychain has (story 007). -->
          <div slot="footer" role={sheet.error && !sheet.adding ? 'alert' : undefined}>
            <nc-list-content-view configuration="groupedFooter" text={sheet.adding ? `${WORDS.asking} ${WORDS.mayAsk}` : sheet.error || WORDS.addFooter}
              text-color={sheet.error && !sheet.adding ? 'systemRed' : undefined}></nc-list-content-view>
          </div>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  .row { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 44px; }
  .label { flex: none; font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .label.disabled { color: var(--nc-color-tertiary-label); }
  .input { flex: 1; min-width: 0; min-height: 22px; }
</style>
