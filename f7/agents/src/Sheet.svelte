<script>
  import { onMount, tick, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListButton from 'framework7-svelte/components/list-button.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { middle } from './truncate.js';
  import { field, itemLink, linkClick, nativeDisabled } from './attachments.js';
  import { KINDS, kindOf, newRow, pictureIssue, readPicture, secretKey, secretLabel, source } from './agent.js';
  import {
    agentById, app, askRemove, canSave, cancelEditor, chats, closeInfo, editAgent, editorErrors, forgetPopup, reducedMotion,
    write,
  } from './agents.svelte.js';

  /** The sheet: one Framework7 Popup for an agent's Info and the registration editor (Add Agent's type picker, then the
   *  form). It opens when mounted and closes once the window shows neither (agents.svelte.js); the window forgets it
   *  only once Framework7 reports it closed, so a sheet dismissed or replaced while it opens or closes never gets a late
   *  callback. */
  let { popup } = $props();
  const key = untrack(() => popup.key);
  const animate = !reducedMotion.matches;

  let infoAgent = $derived(app.info ? agentById(app.info.id) : undefined);
  let errors = $derived(editorErrors());
  let blocked = $derived(!canSave());
  let popupRef;
  let pictureInput;
  let pictureError = $state('');

  /** The chosen file replaces the picture, or is refused beside the field in one sentence (story 002). */
  async function choosePicture(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const issue = pictureIssue(file);
    if (issue) { pictureError = issue; return; }
    try {
      app.editor.fields.picture = await readPicture(file);
      pictureError = '';
      app.editor.error = '';
    } catch {
      pictureError = 'That picture could not be read. Choose another.';
    }
  }
  let closed = false;
  // A sheet sliding away shows nothing, so Info or the editor asked for meanwhile waits for the fresh popup.
  let closing = $state(false);

  const fields = [
    ['name', 'Name', { required: true }],
    ['endpoint', 'Address', { required: true, inputmode: 'url', autocapitalize: 'none', spellcheck: 'false', placeholder: 'wss://agents.example.test/acp' }],
    ['folder', 'Work folder', { autocapitalize: 'none', spellcheck: 'false' }],
  ];
  const kinds = ['remote', 'container', 'program'];
  // The kinds this form can register: a container needs its provider (the registry's `providers`).
  const available = kind => kind === 'remote' || (kind === 'container' && app.registry?.providers?.container?.supported === true);
  const blurbs = { remote: 'Register a running agent’s WebSocket address.', container: 'Run an agent from an image, in a container of its own.' };
  const containerFields = [
    ['command', 'Command', { required: true, placeholder: 'sysadmin-agent', autocapitalize: 'none', spellcheck: 'false' }],
    ['skillsDir', 'Skills folder', { autocapitalize: 'none', spellcheck: 'false' }],
  ];
  let choices = $derived(app.choices ?? { images: [], secrets: [], skills: [] });
  let container = $derived(app.editor?.fields?.kind === 'container');
  // An agent saved with an image or secret this machine no longer lists keeps it in its picker.
  let images = $derived(app.editor?.fields?.image && !choices.images.includes(app.editor.fields.image)
    ? [app.editor.fields.image, ...choices.images] : choices.images);
  const skills = $derived([...new Set([...choices.skills, ...(app.editor?.fields?.skills ?? [])])]);
  const secrets = row => (row.secret && !choices.secrets.some(item => secretKey(item) === secretKey(row.secret))
    ? [row.secret, ...choices.secrets] : choices.secrets);
  const setSecret = (row, key) => { row.secret = key ? choices.secrets.concat(row.secret ?? []).find(item => secretKey(item) === key) : null; };
  const toggleSkill = (name, on) => {
    const fields = app.editor.fields;
    fields.skills = on ? [...fields.skills.filter(item => item !== name), name] : fields.skills.filter(item => item !== name);
  };

  onMount(() => {
    f7ready(() => {
      if (!closed) popupRef.instance().open(animate);
    });
  });
  $effect(() => {
    if (!app.info && !app.editor) untrack(close);
  });
  // Each step of the editor and the Info sheet start at their heading or first action, once the popup is open.
  $effect(() => {
    void app.editor?.step;
    void app.info?.id;
    if (app.popup?.key === key && app.popup.open) untrack(focusStart);
  });

  async function focusStart() {
    await tick();
    if (app.editor) document.getElementById('editor-title')?.focus({ preventScroll: true });
    else if (app.info) (document.getElementById('agents-edit') ?? document.getElementById('agents-info-done'))?.focus({ preventScroll: true });
  }

  function close() {
    if (closed) return;
    closed = true;
    closing = true;
    const live = popupRef?.instance();
    if (live?.opened) live.close(animate);
    else forgetPopup(key);
  }

  function onOpened() {
    if (app.popup?.key !== key) return;
    // The focus effect above moves focus in once the popup is open.
    app.popup.open = true;
  }

  function onClosing() {
    closed = true;
    closing = true;
    if (app.popup?.key === key) app.popup.open = false;
  }

  function edit() {
    const agent = infoAgent;
    const trigger = app.info?.trigger;
    app.info = null;
    editAgent(agent, trigger);
  }

  let label = $derived(closing ? undefined : app.editor ? 'editor-title' : 'information-title');
  let testid = $derived(closing ? undefined : app.editor ? 'agents-editor' : 'agents-information');
</script>

{#snippet save()}<Link role="button" class="ag-strong" disabled={blocked} data-testid="agents-save" onclick={() => void write()}>Save</Link>{/snippet}

<Popup bind:this={popupRef} {animate} class="ag-sheet" inert={!!app.confirm} role="dialog" aria-modal="true" aria-labelledby={label} data-testid={testid}
  swipeToClose={false} closeByBackdropClick={false} onPopupOpened={onOpened} onPopupClose={onClosing} onPopupClosed={() => forgetPopup(key)}>
  {#if closing}
    <!-- Closing: nothing to show or reach -->
  {:else if app.editor}
    <form id="registration-form" class="ag-sheet-form" novalidate data-testid={app.editor.step === 'form' ? 'agents-registration' : undefined}
      onsubmit={event => { event.preventDefault(); void write(); }}>
      <Navbar outline={false} class="nc-centered" right={app.editor.step === 'form' ? save : undefined}>
        {#snippet left()}<Link role="button" data-testid="agents-cancel" onclick={event => cancelEditor(event.currentTarget)}>Cancel</Link>{/snippet}
        {#snippet title()}
          <h2 id="editor-title" class="ag-bar-title" tabindex="-1">
            {app.editor.step === 'type' ? 'Add Agent' : app.editor.id ? 'Edit Agent' : 'New ' + kindOf(app.editor.fields).title + ' Agent'}
          </h2>
        {/snippet}
      </Navbar>
      <div class="ag-sheet-body">
        {#if app.editor.step === 'type'}
          <BlockFooter class="ag-sheet-note">The agent type stays the same after you add it.</BlockFooter>
          <List strong inset dividers mediaList class="ag-kinds">
            {#each kinds as kind (kind)}
              {@const usable = available(kind)}
              <ListItem link="#" title={KINDS[kind].title} noChevron={!usable} disabled={!usable}
                subtitle={usable ? blurbs[kind] : app.registry?.providers?.[kind]?.reason || 'This release cannot register ' + KINDS[kind].title.toLowerCase() + ' agents.'}
                {@attach linkClick(() => { if (usable) editAgent(null, undefined, kind); })}
                {@attach itemLink({ role: 'button', 'aria-label': KINDS[kind].title, 'aria-disabled': usable ? null : 'true',
                  tabindex: usable ? null : '-1', 'data-testid': 'agents-kind-' + kind })}>
                {#snippet media()}
                  <span class="ag-tile" data-tone={KINDS[kind].tone}><Icon f7={KINDS[kind].symbol} aria-hidden="true" /></span>
                {/snippet}
              </ListItem>
            {/each}
          </List>
        {:else}
          <!-- The form's default button: Save is a bar link, so this one gives Enter in a field implicit submission, and
               while it is disabled Enter submits nothing. Hidden from the Tab order and assistive technology. -->
          <button type="submit" class="ag-visually-hidden" tabindex="-1" aria-hidden="true" disabled={blocked}>Save</button>
          <!-- The picture: shown on the agent's tile and as its identity in the list. PNG, JPEG or WebP, cropped square. -->
          <div class="ag-picture">
            <span class="ag-tile ag-picture-tile" data-testid="agents-picture-preview">
              {#if app.editor.fields.picture}<img class="ag-tile-image" src={app.editor.fields.picture} alt="" />{:else}<Icon f7={kindOf(app.editor.fields).symbol} aria-hidden="true" />{/if}
            </span>
            <div class="ag-picture-actions">
              <Button type="button" small tonal data-testid="agents-picture-choose" {@attach nativeDisabled(app.editor.pending)}
                onclick={() => pictureInput.click()}>Choose Picture…</Button>
              {#if app.editor.fields.picture}
                <Button type="button" small tonal data-testid="agents-picture-remove"
                  onclick={() => { app.editor.fields.picture = ''; pictureError = ''; }}>Remove Picture</Button>
              {/if}
            </div>
            <input bind:this={pictureInput} type="file" accept="image/png,image/jpeg,image/webp" class="ag-visually-hidden" tabindex="-1"
              aria-hidden="true" data-testid="agents-picture-input" onchange={choosePicture} />
          </div>
          <BlockFooter class="ag-sheet-note ag-error" role="alert" data-testid="agents-picture-error">{pictureError}</BlockFooter>
          <List strong inset dividers class="ag-fields">
            {#each fields.filter(([name]) => container ? name !== 'endpoint' : true) as [name, title, attributes] (name)}
              <ListInput label={title} type="text" {name} value={app.editor.fields[name]} readonly={app.editor.pending}
                oninput={event => { app.editor.fields[name] = event.target.value; app.editor.error = ''; }}
                {@attach field({ id: 'agent-' + name, ...attributes, 'aria-invalid': errors[name] ? 'true' : null,
                  'aria-describedby': 'error-' + name, 'data-testid': 'agents-field-' + name })}>
                {#snippet info()}<span class="ag-error" id={'error-' + name} role="alert">{errors[name] || ''}</span>{/snippet}
              </ListInput>
            {/each}
          </List>
          {#if container}
            <BlockTitle>Container</BlockTitle>
            <List strong inset dividers class="ag-fields">
              <ListInput label="Image" type="select" name="image" readonly={app.editor.pending}
                onchange={event => { app.editor.fields.image = event.target.value; app.editor.error = ''; }}
                {@attach field({ id: 'agent-image', 'data-testid': 'agents-field-image' })}>
                <option value="" selected={!app.editor.fields.image}>Choose…</option>
                {#each images as image (image)}<option value={image} selected={image === app.editor.fields.image}>{image}</option>{/each}
              </ListInput>
              {#each containerFields as [name, title, attributes] (name)}
                <ListInput label={title} type="text" {name} value={app.editor.fields[name]} readonly={app.editor.pending}
                  oninput={event => { app.editor.fields[name] = event.target.value; app.editor.error = ''; }}
                  {@attach field({ id: 'agent-' + name, ...attributes, 'aria-invalid': errors[name] ? 'true' : null,
                    'aria-describedby': 'error-' + name, 'data-testid': 'agents-field-' + name })}>
                  {#snippet info()}<span class="ag-error" id={'error-' + name} role="alert">{errors[name] || ''}</span>{/snippet}
                </ListInput>
              {/each}
            </List>
            {#if app.choices && !choices.images.length}
              <BlockFooter class="ag-sheet-note" data-testid="agents-no-images">No images on this machine yet. Build or pull one in Containers.</BlockFooter>
            {/if}
            <BlockFooter class="ag-sheet-note ag-error" role="alert" data-testid="agents-choices-error">{app.choicesError}</BlockFooter>
            <BlockFooter class="ag-sheet-note">Each chat gets a container of its own. The command speaks the Agent Client Protocol on stdin and stdout.</BlockFooter>
            <BlockTitle>Environment</BlockTitle>
            {#each app.editor.fields.env as row, index (index)}
              <List strong inset dividers class="ag-fields" data-testid={'agents-env-' + index}>
                <ListInput label="Name" type="text" value={row.name} readonly={app.editor.pending}
                  oninput={event => { row.name = event.target.value; app.editor.error = ''; }}
                  {@attach field({ id: 'agent-env-name-' + index, 'aria-label': 'Variable name ' + (index + 1), autocapitalize: 'none', spellcheck: 'false',
                    placeholder: 'NAME', 'aria-invalid': errors.env?.[index] ? 'true' : null, 'aria-describedby': 'error-env-' + index,
                    'data-testid': 'agents-env-name-' + index })}>
                  {#snippet info()}<span class="ag-error" id={'error-env-' + index} role="alert">{errors.env?.[index] || ''}</span>{/snippet}
                </ListInput>
                <ListInput label="Source" type="select" readonly={app.editor.pending}
                  onchange={event => { row.mode = event.target.value; app.editor.error = ''; }}
                  {@attach field({ 'aria-label': 'Source of variable ' + (index + 1), 'data-testid': 'agents-env-mode-' + index })}>
                  <option value="value" selected={row.mode === 'value'}>Value</option>
                  <option value="secret" selected={row.mode === 'secret'}>Secret</option>
                </ListInput>
                {#if row.mode === 'secret'}
                  <ListInput label="Secret" type="select" readonly={app.editor.pending}
                    onchange={event => { setSecret(row, event.target.value); app.editor.error = ''; }}
                    {@attach field({ 'aria-label': 'Secret of variable ' + (index + 1), 'data-testid': 'agents-env-secret-' + index })}>
                    <option value="" selected={!row.secret}>Choose…</option>
                    {#each secrets(row) as secret (secretKey(secret))}
                      <option value={secretKey(secret)} selected={secretKey(secret) === secretKey(row.secret)}>{secretLabel(secret)}</option>
                    {/each}
                  </ListInput>
                {:else}
                  <ListInput label="Value" type="text" value={row.value} readonly={app.editor.pending}
                    oninput={event => { row.value = event.target.value; app.editor.error = ''; }}
                    {@attach field({ 'aria-label': 'Value of variable ' + (index + 1), autocapitalize: 'none', spellcheck: 'false',
                      'data-testid': 'agents-env-value-' + index })}></ListInput>
                {/if}
                <ListButton title="Remove" color="red" data-testid={'agents-env-remove-' + index}
                  onclick={() => app.editor.fields.env.splice(index, 1)} />
              </List>
            {/each}
            <Block>
              <Button type="button" large tonal data-testid="agents-env-add" {@attach nativeDisabled(app.editor.pending)}
                onclick={() => app.editor.fields.env.push(newRow())}>Add Variable</Button>
            </Block>
            {#if app.choices && !choices.secrets.length}
              <BlockFooter class="ag-sheet-note" data-testid="agents-no-secrets">No secrets yet. Add one in Keychain, then choose it here.</BlockFooter>
            {/if}
            <BlockFooter class="ag-sheet-note">A secret is chosen from Keychain and handed to the container when a chat starts. Its value is never shown here.</BlockFooter>
            <BlockTitle>Skills</BlockTitle>
            <List strong inset dividers class="ag-fields" data-testid="agents-skills">
              {#each skills as name (name)}
                <ListItem checkbox title={name} checked={app.editor.fields.skills.includes(name)}
                  onchange={event => toggleSkill(name, event.target.checked)} />
              {/each}
            </List>
            {#if app.choices && !choices.skills.length}
              <BlockFooter class="ag-sheet-note" data-testid="agents-no-skills">No skills yet. Add one in Skills.</BlockFooter>
            {/if}
          {:else}
            <BlockFooter class="ag-sheet-note">Agent tokens are unavailable on this node.</BlockFooter>
          {/if}
          <BlockFooter class="ag-sheet-note ag-error" role="alert" data-testid="agents-form-error">{app.editor.error}</BlockFooter>
          {#if app.editor.id}
            <Block>
              <Button type="button" large tonal color="red" disabled={app.editor.pending} data-testid="agents-remove"
                {@attach nativeDisabled(app.editor.pending)} onclick={event => askRemove(event.currentTarget)}>Remove Agent</Button>
            </Block>
          {/if}
        {/if}
      </div>
    </form>
  {:else if infoAgent}
    {@const [sourceLabel, sourceValue] = source(infoAgent)}
    <Navbar outline={false} class="nc-centered">
      {#snippet title()}<h2 id="information-title" class="ag-bar-title" title={infoAgent.name}>{infoAgent.name}</h2>{/snippet}
      {#snippet right()}<Link role="button" class="ag-strong" id="agents-info-done" data-testid="agents-info-done" onclick={closeInfo}>Done</Link>{/snippet}
    </Navbar>
    <div class="ag-sheet-body">
      <List strong inset dividers class="ag-values">
        {#each [['Type', kindOf(infoAgent).title], [sourceLabel, sourceValue], ['Work folder', infoAgent.folder],
          ['Chats', String(chats().filter(chat => chat.agent === infoAgent.id).length)]] as [name, value] (name)}
          <ListItem title={name}>
            {#snippet after()}<span class="ag-middle" use:middle={value}></span>{/snippet}
          </ListItem>
        {/each}
      </List>
      {#if infoAgent.kind === 'remote' || infoAgent.kind === 'container'}
        <Block>
          <Button type="button" large fill id="agents-edit" data-testid="agents-edit" onclick={edit}>Edit Agent</Button>
        </Block>
      {/if}
    </div>
  {/if}
</Popup>
