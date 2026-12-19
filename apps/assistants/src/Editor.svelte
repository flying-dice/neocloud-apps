<script>
  import Sheet from '@neocloud/uikit/patterns/Sheet.svelte';
  import NavigationStack from '@neocloud/uikit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import ProfileHeader from '@neocloud/uikit/patterns/ProfileHeader.svelte';
  import FormList from '@neocloud/uikit/patterns/FormList.svelte';
  import { KINDS, REGISTERABLE, envName, isComplete, secretLabel } from './model.js';
  import { app, cancelEditor, editorChanged, saveEditor } from './store.svelte.js';
  import { photoFrom } from './photo.js';
  import { monogram } from '@neocloud/uikit/patterns/icon-tile.js';

  let photoInput;
  async function choosePhoto(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try { app.editor.draft.picture = await photoFrom(file); app.editor.error = ''; }
    catch (error) { app.editor.error = error.message; }
  }

  // Plain environment variables (not from Keychain), each written NAME=value.
  const plain = $derived(draft.env.map((entry, index) => ({ entry, index })).filter(({ entry }) => !entry.secret));
  const setVariable = (index, text) => {
    const cut = text.indexOf('=');
    const name = (cut < 0 ? text : text.slice(0, cut)).trim();
    const value = cut < 0 ? '' : text.slice(cut + 1);
    app.editor.draft.env[index] = { name, value };
  };
  const addVariable = () => { app.editor.draft.env = [...draft.env, { name: '', value: '' }]; };
  const removeVariable = index => { app.editor.draft.env = draft.env.filter((_, i) => i !== index); };
  const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
  const variableErrors = $derived(plain.some(({ entry }) => !NAME.test(entry.name)) ? ['Name each variable with letters, digits and underscores, as NAME=value.'] : []);

  // Contacts' New Contact and Edit: Cancel and Done, the picture, the name, then the kind's fields. Done waits until the
  // name and the fields the kind needs are filled in; Cancel asks before throwing changes away; Edit ends in Delete.
  const draft = $derived(app.editor.draft);
  const set = key => value => { app.editor.draft[key] = value; app.editor.error = ''; };

  // A secret is an environment variable naming a Keychain item; choosing one gives it a name from the item.
  const same = (a, b) => a.service === b.service && a.account === b.account;
  const toggleSecret = secret => on => {
    app.editor.draft.env = on ? [...draft.env, { name: envName(secret), secret }] : draft.env.filter(entry => !(entry.secret && same(entry.secret, secret)));
  };
  const toggleSkill = skill => on => {
    app.editor.draft.skills = on ? [...draft.skills, skill] : draft.skills.filter(item => item !== skill);
  };
  // Images: the node's, plus the one already set if the node no longer has it.
  const images = $derived([...new Set([...(draft.image ? [draft.image] : []), ...app.choices.images])]);
  const secrets = $derived([...app.choices.secrets, ...draft.env.filter(e => e.secret && !app.choices.secrets.some(s => same(s, e.secret))).map(e => e.secret)]);

  const sections = $derived([
    { id: 'name', errors: app.editor.error ? [app.editor.error] : [],
      rows: [{ id: 'name', placeholder: 'Name', value: draft.name, oninput: set('name'), autocapitalize: 'words', testid: 'field-name' }] },
    { id: 'kind', footer: KINDS[draft.kind].how, rows: [{ id: 'kind', kind: 'choice', label: 'Kind', value: draft.kind, onchange: set('kind'),
      testid: 'field-kind', options: REGISTERABLE.map(id => ({ value: id, label: KINDS[id].title })) }] },
    // Contacts' edit fields: each label small and tinted over its field.
    { id: 'fields', rows: [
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
      { id: 'secrets', footer: app.choices.secrets.length ? undefined : 'Keychain has no items yet.',
        repeating: { addTitle: 'add secret', choices: secrets.map(secret => ({ label: secretLabel(secret), secret })),
          onpick: choice => toggleSecret(choice.secret)(true), onremove: item => toggleSecret(item.secret)(false),
          items: draft.env.filter(entry => entry.secret).map(entry => ({ id: 'secret-' + secretLabel(entry.secret), label: 'secret', value: secretLabel(entry.secret), secret: entry.secret })) } },
      { id: 'skills', footer: app.choices.skills.length ? undefined : 'The Skills app has no skills yet.',
        repeating: { addTitle: 'add skill', choices: [...new Set([...app.choices.skills, ...draft.skills])].map(skill => ({ label: skill })),
          onpick: choice => toggleSkill(choice.label)(true), onremove: item => toggleSkill(item.value)(false),
          items: draft.skills.map(skill => ({ id: 'skill-' + skill, label: 'skill', value: skill })) } },
      { id: 'variables', header: 'Variables', errors: variableErrors, footer: 'Plain values the assistant gets as environment variables. Keep secrets in Keychain.',
        repeating: { addTitle: 'add variable', removeLabel: 'Remove variable', mono: true, onadd: addVariable, onremove: item => removeVariable(item.index),
          oninput: (item, text) => setVariable(item.index, text),
          items: plain.map(({ entry, index }) => ({ id: 'var-' + index, index, label: 'NAME=value', value: entry.name || entry.value ? `${entry.name}=${entry.value ?? ''}` : '' })) } },
    ] : []),
    { id: 'notes', rows: [{ id: 'notes', stacked: true, lines: 2, label: 'Notes', value: draft.notes ?? '', oninput: set('notes'), testid: 'field-notes' }] },
    ...(app.editor.isNew ? [] : [{ id: 'delete', rows: [{ id: 'delete', kind: 'action', label: 'Delete Assistant', destructive: true,
      testid: 'delete-assistant', onselect: () => (app.alert = { kind: 'delete', id: draft.id }) }] }]),
  ]);
</script>

<Sheet open={!app.editor.closing} ondismiss={cancelEditor} onclosed={() => (app.editor = null)} data-testid="editor">
  <NavigationStack bar="solid" largeTitles={false}>
    <Screen title={app.editor.isNew ? 'New Assistant' : ''} ground="grouped" items={{
      leading: [{ systemItem: 'cancel', testid: 'editor-cancel', onselect: cancelEditor }],
      trailing: [{ systemItem: 'done', prominent: true, disabled: app.editor.saving || !isComplete(draft) || !editorChanged() || variableErrors.length > 0,
        testid: 'editor-done', onselect: saveEditor }],
    }}>
      <ProfileHeader title={undefined} size={120} image={draft.picture || monogram(draft.name, 120)}
        link={{ title: draft.picture ? 'Change Photo' : 'Add Photo', capsule: true, onselect: () => photoInput.click() }} />
      {#if draft.picture}
        <button type="button" class="remove-photo" onclick={() => (app.editor.draft.picture = '')}>Remove Photo</button>
      {/if}
      <input bind:this={photoInput} type="file" accept="image/*" hidden onchange={choosePhoto} />
      <FormList {sections} />
    </Screen>
  </NavigationStack>
</Sheet>

<style>
  .remove-photo { display: block; margin: -8px auto 8px; border: 0; background: none; font: var(--ui-font-subheadline); color: var(--ui-color-system-red); cursor: pointer; }
</style>
