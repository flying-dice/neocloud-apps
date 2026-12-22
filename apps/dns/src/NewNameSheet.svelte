<script lang="ts">
  import { canAdd, draftIsEmpty, draftProblem, example } from './model.ts';
  import { addDraft, app, cancelDraft, editDraft, sheetGone, touch } from './store.svelte.ts';
  import { field, switchedOn } from './field.ts';
  import Footer from './Footer.svelte';

  // New Name, as Contacts' New Contact: a sheet with Cancel and Add in its bar, the name field ready to type in (rule 16),
  // and a question before typing is thrown away (story 008). A field's problem shows once the person has left it or
  // pressed Return, never while typing (story 004).
  const draft = $derived(app.draft!);
  let address: HTMLElement | undefined = $state();

  function handleEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || app.alert || app.closing || draft.adding) return;
    event.preventDefault();
    cancelDraft();
  }
</script>

<svelte:window onkeydown={handleEscape} />

<nc-sheet presented={!app.closing || undefined} detents="large" data-testid="new-name-sheet"
  is-modal-in-presentation={!draftIsEmpty(draft) || undefined} ondidAttemptToDismiss={cancelDraft} ondidDismiss={sheetGone}>
  <nc-stack>
    <nc-screen title="New Name">
      <nc-bar-item system-item="cancel" placement="leading" data-testid="cancel" onclick={cancelDraft}></nc-bar-item>
      <nc-bar-item title="Add" prominent disabled={!canAdd(draft) || undefined} data-testid="add" onclick={addDraft}></nc-bar-item>
      <nc-list>
        <nc-section>
          <!-- The value at the trailing edge, as Settings' Configure IP › Manual sets its fields. -->
          <nc-row>
            <label class="labelled"><span>Name</span>
              <!-- svelte-ignore a11y_autofocus -->
              <nc-text-field class="value" placeholder="nas.home" accessibility-label="Name" text-alignment="right" autofocus
                autocapitalization-type="none" autocorrection-type="no" return-key-type="next" data-testid="name-field"
                {@attach field({ value: draft.name, oninput: text => editDraft('name', text), onleave: () => touch('name'),
                  onreturn: () => { touch('name'); (address as HTMLElement & { focus(): void } | undefined)?.focus(); } })}></nc-text-field>
            </label>
          </nc-row>
          <nc-row>
            <label class="labelled"><span>Address</span>
              <nc-text-field bind:this={address} class="value" placeholder="192.168.1.10" accessibility-label="Address" text-alignment="right"
                keyboard-type="numbersAndPunctuation" autocapitalization-type="none" autocorrection-type="no" return-key-type="done"
                data-testid="address-field"
                {@attach field({ value: draft.address, oninput: text => editDraft('address', text), onleave: () => touch('address'),
                  onreturn: () => { touch('address'); if (canAdd(draft)) addDraft(); } })}></nc-text-field>
            </label>
          </nc-row>
          {#if draftProblem(draft)}<div slot="footer"><Footer problem={draftProblem(draft)} /></div>{/if}
        </nc-section>
        <nc-section>
          <nc-row text="Every Name Under It" accessory="switch" {@attach switchedOn(draft.subdomains)} data-testid="subdomains"
            onchange={(event: CustomEvent<{ on: boolean }>) => editDraft('subdomains', event.detail.on)}></nc-row>
          <div slot="footer"><Footer note={`Also answers for names under it, like files.${example(draft)}.`} /></div>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  .labelled { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 44px; font: var(--nc-font-body); color: var(--nc-color-label); }
  .labelled span { flex: none; }
  .value { flex: 1; min-width: 0; }
</style>
