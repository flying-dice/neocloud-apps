<script>
  import { onMount, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { fieldInput, toggleInput } from './attachments.js';
  import {
    addRecord, app, canAdd, cancelEditor, checkField, editField, editorError, reducedMotion, registerSheet, sheet,
    sheetClosed, sheetClosing, sheetOpened,
  } from './dns.svelte.js';

  /** The prototype's Add sheet (story 004) in a Framework7 Popup: Cancel, New Name and Add in its bar; Name and Address
   *  on one island, the error or the hint under it; then the switch with what it answers for. */
  let { opening } = $props();
  const key = untrack(() => opening.key);
  const animate = !reducedMotion.matches;

  let popup;
  let closed = false;
  // The editor stays filled while the sheet slides away.
  let form = $state(untrack(() => app.editor));
  $effect(() => { if (app.editor) form = app.editor; });
  let error = $derived(editorError());

  /** What the switch adds, under it (the prototype's footer). */
  const wildcardHint = ({ name, subdomains }) => {
    const shown = name.trim().replace(/\.$/, '').toLowerCase() || 'name';
    return subdomains ? 'Also answers for *.' + shown + ', like www.' + shown + '.' : 'Turn on to answer for names under this one too.';
  };

  onMount(() => {
    f7ready(() => {
      // A sheet cancelled before Framework7 was ready never opens.
      if (closed || sheet.open?.key !== key) return;
      registerSheet(popup.instance());
      popup.instance().open(animate);
    });
  });

  function opened() {
    sheetOpened(key);
    // The sheet opens on its first field, unless the person has already moved into it.
    const el = popup.instance()?.el;
    if (!el?.contains(document.activeElement)) document.getElementById('record-name-input')?.focus();
  }

  function closing() {
    closed = true;
    sheetClosing(key);
  }

  function submitKey(event) {
    if (event.key !== 'Enter' || !event.target.matches('input:not([type="checkbox"])')) return;
    event.preventDefault();
    void addRecord();
  }
</script>

{#snippet cancel()}
  <Link id="cancel-record" role="button" disabled={app.busy} aria-disabled={String(app.busy)} data-action="cancel"
    data-testid="cancel-record" onClick={cancelEditor}>Cancel</Link>
{/snippet}
{#snippet add()}
  <Link role="button" disabled={!canAdd()} aria-disabled={String(!canAdd())} data-testid="save-record" onClick={() => addRecord()}>
    <strong>Add</strong>
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="edit-title" class="dn-heading">New Name</h2>{/snippet}

<Popup bind:this={popup} {animate} closeByBackdropClick={false} swipeToClose={false} class="dn-sheet" id="edit-popup"
  role="dialog" aria-modal="true" aria-labelledby="edit-title" inert={app.asking}
  onPopupOpened={opened} onPopupClose={closing} onPopupClosed={() => sheetClosed(key, popup.instance()?.el)}>
  <Page pageContent={false}>
    <Navbar outline={false} left={cancel} title={barTitle} right={add} />
    <PageContent>
      {#if form}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div id="record-form" data-testid="record-form" onkeydown={submitKey}>
          <List inset strong dividers class="dn-fields">
            <ListInput label="Name" type="text" placeholder="nas.example.test" value={form.name} maxlength={254}
              autocapitalize="off" autocorrect="off" spellcheck={false}
              class={form.issues.name ? 'dn-invalid' : undefined} data-testid="record-name"
              onInput={event => editField('name', event.target.value)} onBlur={() => checkField('name')}
              {@attach fieldInput({ label: 'Name', error: form.issues.name, id: 'record-name-input' })} />
            <ListInput label="Address" type="text" inputmode="url" placeholder="192.0.2.10" value={form.address} maxlength={45}
              autocapitalize="off" autocorrect="off" spellcheck={false}
              class={'dn-mono-field' + (form.issues.address ? ' dn-invalid' : '')} data-testid="record-address"
              onInput={event => editField('address', event.target.value)} onBlur={() => checkField('address')}
              {@attach fieldInput({ label: 'Address', error: form.issues.address || form.refusal, id: 'record-address-input' })} />
          </List>
          {#if error}
            <BlockFooter class="dn-error" id="record-error" role="alert">{error}</BlockFooter>
          {:else}
            <BlockFooter>The server answers for the name with the address.</BlockFooter>
          {/if}
          <List inset strong>
            <ListItem title="Every Name Under It">
              {#snippet after()}
                <Toggle class="dn-toggle" checked={form.subdomains} disabled={app.busy}
                  onChange={event => editField('subdomains', event.target.checked)}
                  {@attach toggleInput({ label: 'Every Name Under It', testId: 'record-subdomains' })} />
              {/snippet}
            </ListItem>
          </List>
          <BlockFooter>{wildcardHint(form)}</BlockFooter>
        </div>
      {/if}
    </PageContent>
  </Page>
</Popup>
