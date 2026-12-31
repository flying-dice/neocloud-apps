<script lang="ts">
  import ProfileHeader from './ProfileHeader.svelte';
  import Form from './Form.svelte';
  import { KINDS, REGISTERABLE, envName, isComplete, isSecret, secretLabel } from './model.ts';
  import { app, cancelEditor, editorChanged, saveEditor } from './store.svelte.ts';
  import { photoFrom } from './photo.ts';
  import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import type { Draft, SecretRef } from './types.ts';

  // Shown only while there is a form in front (App.svelte).
  const editor = $derived(app.editor!);

  let photoInput: HTMLInputElement | undefined;
  async function choosePhoto(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try { editor.draft.picture = await photoFrom(file); editor.error = ''; }
    catch (error) { editor.error = (error as Error).message; }
  }

  // Contacts' New Contact and Edit: Cancel and Done, the picture, the name, then the kind's fields. Done waits until the
  // name and the fields the kind needs are filled in; Cancel asks before throwing changes away; Edit ends in Delete.
  const draft = $derived(editor.draft);
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => { editor.draft[key] = value; editor.error = ''; };

  // Plain environment variables (not from Keychain), each written NAME=value.
  const plain = $derived(draft.env.map((entry, index) => ({ entry, index })).filter(({ entry }) => !entry.secret));
  const setVariable = (index: number, text: string) => {
    const cut = text.indexOf('=');
    const name = (cut < 0 ? text : text.slice(0, cut)).trim();
    const value = cut < 0 ? '' : text.slice(cut + 1);
    editor.draft.env[index] = { name, value };
  };
  const addVariable = () => { editor.draft.env = [...draft.env, { name: '', value: '' }]; };
  const removeVariable = (index: number) => { editor.draft.env = draft.env.filter((_, i) => i !== index); };
  const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
  const variableErrors = $derived(plain.some(({ entry }) => !NAME.test(entry.name)) ? ['Name each variable with letters, digits and underscores, as NAME=value.'] : []);

  // A secret is an environment variable naming a Keychain item; choosing one gives it a name from the item.
  const same = (a: SecretRef, b: SecretRef) => a.service === b.service && a.account === b.account;
  const toggleSecret = (secret: SecretRef) => (on: boolean) => {
    editor.draft.env = on ? [...draft.env, { name: envName(secret), secret }] : draft.env.filter(entry => !(entry.secret && same(entry.secret, secret)));
  };
  const toggleSkill = (skill: string) => (on: boolean) => {
    editor.draft.skills = on ? [...draft.skills, skill] : draft.skills.filter(item => item !== skill);
  };
  // Images: the node's, plus the one already set if the node no longer has it.
  const images = $derived([...new Set([...(draft.image ? [draft.image] : []), ...app.choices.images])]);
  const secrets = $derived([...app.choices.secrets, ...draft.env.filter(isSecret).filter(e => !app.choices.secrets.some(s => same(s, e.secret))).map(e => e.secret)]);

  const sections = $derived([
    { id: 'name', errors: editor.error ? [editor.error] : [],
      rows: [{ id: 'name', placeholder: 'Name', value: draft.name, oninput: set('name'), autocapitalize: 'words', testid: 'field-name' }] },
    { id: 'kind', footer: KINDS[draft.kind].how, rows: [{ id: 'kind', kind: 'choice', label: 'Kind', value: draft.kind, onchange: set('kind'),
      testid: 'field-kind', options: REGISTERABLE.map(id => ({ value: id, label: KINDS[id].title })) }] },
    // Contacts' edit fields: each label small and tinted over its field.
    // If the images, secrets and skills couldn't be read, the server's reason is here, under the image.
    { id: 'fields', errors: draft.kind === 'container' && app.choicesError ? [app.choicesError] : [], rows: [
      ...(draft.kind === 'remote' ? [{ id: 'endpoint', stacked: true, label: 'address', placeholder: 'wss://host/acp', value: draft.endpoint,
        oninput: set('endpoint'), keyboard: 'URL', autocapitalize: 'none', testid: 'field-endpoint' }] : []),
      ...(draft.kind === 'container' ? [
        { id: 'image', kind: 'choice', stacked: true, label: 'image', value: draft.image, placeholder: 'Choose…',
          options: images.map(image => ({ value: image, label: image })), onchange: set('image'), testid: 'field-image' },
        { id: 'command', stacked: true, mono: true, label: 'command', placeholder: 'assistant-acp', value: draft.command, oninput: set('command'), autocapitalize: 'none', testid: 'field-command' },
      ] : []),
      { id: 'folder', stacked: true, mono: true, label: 'work folder', placeholder: '/workspace', value: draft.folder, oninput: set('folder'), autocapitalize: 'none', testid: 'field-folder' },
    ] },
    ...(draft.kind === 'container' ? [
      // Contacts' repeating fields: each with a red −, and a green ⊕ row offering the ones not yet given.
      { id: 'secrets', footer: app.choicesError || app.choices.secrets.length ? undefined : 'Keychain has no items yet.',
        repeating: { addTitle: 'add secret', choices: secrets.map(secret => ({ label: secretLabel(secret), secret })),
          onpick: (choice: { secret: SecretRef }) => toggleSecret(choice.secret)(true), onremove: (item: { secret: SecretRef }) => toggleSecret(item.secret)(false),
          items: draft.env.filter(isSecret).map(entry => ({ id: 'secret-' + secretLabel(entry.secret), label: 'secret', value: secretLabel(entry.secret), secret: entry.secret })) } },
      { id: 'skills', footer: app.choicesError || app.choices.skills.length ? undefined : 'The Skills app has no skills yet.',
        repeating: { addTitle: 'add skill', choices: [...new Set([...app.choices.skills, ...draft.skills])].map(skill => ({ label: skill })),
          onpick: (choice: { label: string }) => toggleSkill(choice.label)(true), onremove: (item: { value: string }) => toggleSkill(item.value)(false),
          items: draft.skills.map(skill => ({ id: 'skill-' + skill, label: 'skill', value: skill })) } },
      { id: 'variables', header: 'Variables', errors: variableErrors, footer: 'Plain values the assistant gets as environment variables. Keep secrets in Keychain.',
        repeating: { addTitle: 'add variable', removeLabel: 'Remove variable', mono: true, onadd: addVariable, onremove: (item: { index: number }) => removeVariable(item.index),
          oninput: (item: { index: number }, text: string) => setVariable(item.index, text),
          items: plain.map(({ entry, index }) => ({ id: 'var-' + index, index, label: 'NAME=value', value: entry.name || entry.value ? `${entry.name}=${entry.value ?? ''}` : '' })) } },
    ] : []),
    { id: 'notes', rows: [{ id: 'notes', stacked: true, lines: 2, label: 'Notes', value: draft.notes ?? '', oninput: set('notes'), testid: 'field-notes' }] },
    ...(editor.isNew ? [] : [{ id: 'delete', rows: [{ id: 'delete', kind: 'action', label: 'Delete Assistant', destructive: true,
      testid: 'delete-assistant', onselect: () => { if (draft.id !== null) app.alert = { kind: 'delete', id: draft.id }; } }] }]),
  ]);
</script>

<!-- Contacts' New Contact and Edit, as a sheet: Cancel and Done, the picture, then the form. With changes, a swipe down
     doesn't throw them away: it asks, as Cancel does. -->
<nc-sheet presented={!editor.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="editor"
  is-modal-in-presentation={editorChanged() || undefined} ondidAttemptToDismiss={cancelEditor} ondidDismiss={() => (app.editor = null)}>
  <nc-stack>
    <nc-screen title={editor.isNew ? 'New Assistant' : ''}>
      <nc-bar-item system-item="cancel" placement="leading" data-testid="editor-cancel" onclick={cancelEditor}></nc-bar-item>
      <nc-bar-item system-item="done" prominent data-testid="editor-done" onclick={saveEditor}
        disabled={(editor.saving || !isComplete(draft) || !editorChanged() || variableErrors.length > 0) || undefined}></nc-bar-item>
      <ProfileHeader size={120} image={draft.picture || monogram(draft.name, 120)}
        link={{ title: draft.picture ? 'Change Photo' : 'Add Photo', onselect: () => photoInput?.click() }} />
      {#if draft.picture}
        <button type="button" class="remove-photo" onclick={() => (editor.draft.picture = '')}>Remove Photo</button>
      {/if}
      <input bind:this={photoInput} type="file" accept="image/*" hidden onchange={choosePhoto} />
      <Form {sections} />
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  .remove-photo { display: block; margin: -8px auto 8px; border: 0; background: none; font: var(--nc-font-subheadline); color: var(--nc-color-system-red); cursor: pointer; }
</style>
