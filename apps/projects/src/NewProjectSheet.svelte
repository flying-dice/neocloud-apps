<script lang="ts">
  import { app, addProject } from './store.svelte.ts';
  import { LIMITS, canAddProject, capped, colourVar, freeKey, keyProblem, nameProblem, nextPalette, suggestKey } from './model.ts';

  // New Project, as Reminders' New List: a name, a key (suggested from the name until the person types one), and the
  // colour it will get; Cancel and Add in the bar. The rule that is unmet shows under the fields, in one sentence
  // (story 002). Typing stops at the limits (decisions/003).
  type Field = HTMLElement & { text: string };
  let name = $state('');
  let key = $state('');
  let keyTouched = false;
  let closing = $state(false);
  let asking = $state(false);
  let adding = $state(false);
  const dirty = $derived(!!name || !!key);
  const problem = $derived(nameProblem(name) ?? keyProblem(key, app.workspace.projects));
  const colour = $derived(nextPalette(app.workspace.projects));

  /** A field's text and edits: the value is written into the field only while it isn't being edited. */
  const edits = (value: () => string, set: (text: string, field: Field) => void) => (element: HTMLElement) => {
    const field = element as Field;
    $effect(() => { const text = value(); if (field.text !== text) field.text = text; });
    const changed = () => set(field.text ?? '', field);
    field.addEventListener('editingChanged', changed);
    return () => field.removeEventListener('editingChanged', changed);
  };
  const setName = (text: string) => { name = capped(text, LIMITS.name); if (!keyTouched) key = freeKey(suggestKey(name), app.workspace.projects); };
  const setKey = (text: string) => { key = capped(text.toUpperCase().replace(/\s/g, ''), LIMITS.key); keyTouched = true; };

  const cancel = () => { if (dirty) asking = true; else closing = true; };
  async function add() {
    if (!canAddProject(name, key, app.workspace.projects) || adding) return;
    adding = true;
    if (!(await addProject(name, key))) adding = false;
  }
</script>

<nc-sheet presented={!closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="new-project-sheet"
  is-modal-in-presentation={dirty || undefined} ondidAttemptToDismiss={cancel} ondidDismiss={() => (app.newProject = false)}>
  <nc-stack>
    <nc-screen title="New Project">
      <nc-bar-item system-item="cancel" placement="leading" data-testid="new-project-cancel" onclick={cancel}></nc-bar-item>
      <nc-bar-item title="Add" prominent data-testid="new-project-add" disabled={!canAddProject(name, key, app.workspace.projects) || adding || undefined}
        onclick={add}></nc-bar-item>
      <nc-list>
        <nc-section>
          <nc-row>
            <nc-text-field class="field" border-style="none" placeholder="Name" autofocus return-key-type="next" autocapitalization-type="words"
              data-testid="project-name" {@attach edits(() => name, setName)}></nc-text-field>
          </nc-row>
          <nc-row>
            <nc-text-field class="field" border-style="none" placeholder="Key" autocapitalization-type="allCharacters" autocorrection-type="no"
              spell-checking-type="no" return-key-type="done" data-testid="project-key" {@attach edits(() => key, setKey)}
              onprimaryActionTriggered={add}></nc-text-field>
          </nc-row>
          <p slot="footer" class="footer" class:problem>{problem ?? 'The key starts the name of each of its issues, like WEB-1.'}</p>
        </nc-section>
        <nc-section footer="Each new project takes the next colour.">
          <nc-row aria-label={`Colour, ${colour.name}`}>
            <span class="colour"><span>Colour</span><span class="value"><span class="dot" style:background={colourVar(colour.colour)}></span>{colour.name}</span></span>
          </nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

{#if asking}
  <!-- As iOS 18 Contacts: leaving with changes asks first. -->
  <nc-alert-controller presented preferred-style="actionSheet"
    onactionTriggered={(event: CustomEvent<{ index: number }>) => { asking = false; if (event.detail?.index === 0) closing = true; }}
    ondidDismiss={() => (asking = false)}>
    <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{/if}

<style>
  /* The kit's field is a flex box that centres its text: the row's 44 pt, text on its centre line. */
  .field { width: 100%; min-height: 44px; }
  /* A grouped footer's type and place; red when it names the rule that is unmet. */
  .footer { margin: 0; padding-top: 6px; padding-bottom: 6px; font: var(--nc-font-footnote); line-height: 18px; color: var(--nc-color-secondary-label); }
  .problem { color: var(--nc-color-system-red); }
  .colour { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 44px; font: var(--nc-font-body); color: var(--nc-color-label); }
  .value { display: inline-flex; align-items: center; gap: 6px; color: var(--nc-color-secondary-label); }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
</style>
