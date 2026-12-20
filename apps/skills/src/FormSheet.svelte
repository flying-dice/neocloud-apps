<script lang="ts">
  import { DESCRIPTION_HELP, NAME_HELP, descriptionError, nameError, pathError } from './model.ts';
  import { app, closeForm, submitForm } from './store.svelte.ts';

  // New Skill and Rename Skill, New File and Rename File: Contacts' small form sheet, Cancel and the action in the bar,
  // the action unavailable until the form can be saved. A refusal is one sentence under its field, in red, saying the
  // rule and giving an example, as Settings explains a field in its footer.
  // Shown only while there is a form in front (App.svelte).
  const form = $derived(app.form!);
  const naming = $derived(form.kind === 'new-skill' || form.kind === 'rename-skill');
  const adding = $derived(form.kind === 'new-skill' || form.kind === 'new-file');
  const skill = $derived(form.kind === 'new-skill' ? null : app.skill?.id === form.skill ? app.skill : null);
  const skillName = $derived(form.kind === 'new-skill' ? '' : app.skills.find(entry => entry.id === form.skill)?.name ?? '');
  // What it is now: the skill's name or the file's path (nothing for something new).
  const current = $derived(form.kind === 'rename-skill' ? skillName
    : form.kind === 'rename-file' ? skill?.files.find(file => file.id === form.file)?.path ?? '' : '');

  // svelte-ignore state_referenced_locally
  let value = $state(current);
  let description = $state('');
  let refusal = $state('');
  let saving = $state(false);

  const error = $derived(refusal || (naming
    ? nameError(value, app.skills.map(entry => entry.name).filter(name => name !== current))
    : pathError(value, (skill?.files.map(file => file.path) ?? []).filter(path => path !== current))));
  const descriptionProblem = $derived(form.kind === 'new-skill' ? descriptionError(description) : null);
  // Done stays unavailable until the name or path changes, as Contacts' Done does.
  const ready = $derived(!!value && value !== current && !error && !descriptionProblem && !saving);
  const help = $derived(naming ? NAME_HELP : `A path inside ${skillName || 'the skill'}, like notes/checks.md.`);
  const title = $derived({ 'new-skill': 'New Skill', 'rename-skill': 'Rename Skill', 'new-file': 'New File', 'rename-file': 'Rename File' }[form.kind]);

  async function submit() {
    if (!ready) return;
    saving = true;
    refusal = await submitForm(form, value.trim(), description);
    saving = false;
  }

  /** The field's text: written in only while it isn't being edited, so typing is never reset under the person. */
  const edits = (field: HTMLElement & { text?: string }) => {
    if (field.text !== value) field.text = value;
    const changed = (event: Event) => { value = (event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? ''; refusal = ''; };
    const enter = () => submit();
    field.addEventListener('editingChanged', changed);
    field.addEventListener('primaryActionTriggered', enter);
    return () => { field.removeEventListener('editingChanged', changed); field.removeEventListener('primaryActionTriggered', enter); };
  };
  // Escape on a hardware keyboard is Cancel.
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !app.alert) { event.preventDefault(); closeForm(); } };
</script>

<svelte:window onkeydown={escape} />

<nc-sheet presented={!form.closing || undefined} modal-presentation-style="formSheet" detents="medium,large" selected-detent-identifier="large"
  prefers-grabber-visible data-testid="form" ondidDismiss={() => (app.form = null)}>
  <nc-stack>
    <nc-screen {title}>
      <nc-bar-item system-item="cancel" placement="leading" data-testid="form-cancel" onclick={closeForm}></nc-bar-item>
      <nc-bar-item title={adding ? 'Add' : 'Done'} prominent data-testid="form-done" disabled={!ready || undefined} onclick={submit}></nc-bar-item>
      <nc-list>
        <nc-section>
          <nc-row>
            <nc-text-field class="field" placeholder={naming ? 'Name' : 'Path'} accessibility-label={naming ? 'Name' : 'Path'}
              autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no" return-key-type="done" autofocus
              text-color={error ? 'systemRed' : undefined} data-testid="form-field" {@attach edits}></nc-text-field>
          </nc-row>
          <p slot="footer" class={['footer', !!error && 'error']} role={error ? 'alert' : undefined}>{error || help}</p>
        </nc-section>
        {#if form.kind === 'new-skill'}
          <nc-section>
            <nc-row>
              <textarea class="description" placeholder="Description" aria-label="Description" rows="3" bind:value={description}></textarea>
            </nc-row>
            <p slot="footer" class={['footer', !!descriptionProblem && 'error']}>{descriptionProblem || DESCRIPTION_HELP}</p>
          </nc-section>
        {/if}
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  .field { width: 100%; min-height: 44px; }
  /* A TextField with axis .vertical and lineLimit(3...8): three lines to start, growing to eight. */
  .description { box-sizing: border-box; width: 100%; min-height: 64px; max-height: 176px; margin: 11px 0; padding: 0; border: 0; outline: none; resize: none;
    field-sizing: content; background: transparent; font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); caret-color: var(--nc-tint); }
  .description::placeholder { color: var(--nc-color-placeholder-text); opacity: 1; }
  .footer { margin: 0; padding: 6px calc(var(--nc-m-list-inset-grouped-inset, 20px) + 20px) 12px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .footer.error { color: var(--nc-color-system-red); }
</style>
