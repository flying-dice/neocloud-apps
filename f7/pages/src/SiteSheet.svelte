<script>
  import { onMount, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import {
    app, cancelSheet, offered, reducedMotion, registerSheet, saveSheet, sheet, sheetCheck, sheetClosed, sheetClosing,
    sheetOpened, sheetReady,
  } from './pages.svelte.js';

  /** The Add and Edit Site sheet (stories 004, 005) in a Framework7 Popup: Cancel, the title and Add or Save in its bar,
   *  the fields in one group, and the hint or the field's error under it (decision 011). */
  let { opening } = $props();
  const key = untrack(() => opening.key);
  const animate = !reducedMotion.matches;

  let popup;
  let closed = false;
  let caps = $derived(offered());
  /** A refusal from the provider until the values change, else the sheet's own check. */
  let issue = $derived(sheet.issue ?? sheetCheck());
  let fields = $derived([
    ['name', 'Name', 'Site name', {}],
    ['folder', 'Folder', '/srv/sites/example', { autocapitalize: 'off' }],
    ['port', 'Port', caps.has('hostnames') ? 'None' : '8081', { inputmode: 'numeric' }],
    ...(caps.has('hostnames') ? [['hostnames', 'Hostnames', 'blog.home', { autocapitalize: 'off' }]] : []),
  ]);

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
    popup.instance().el.querySelector('[data-testid="field-name"] input')?.focus();
  }

  function closing() {
    closed = true;
    sheetClosing(key);
  }

  function edit(field, text) {
    sheet.values[field] = text;
    sheet.issue = null;
  }

  /** The field's own input carries its name, its validity and the reason, as the Fleet sheet did (story 004). */
  function described(label, message) {
    return item => {
      const input = item.querySelector('input');
      input.setAttribute('aria-label', label);
      input.setAttribute('aria-invalid', String(Boolean(message)));
      if (message) input.setAttribute('aria-description', message);
      else input.removeAttribute('aria-description');
    };
  }

  function submitKey(event) {
    if (event.key !== 'Enter' || !event.target.matches('input')) return;
    event.preventDefault();
    void saveSheet();
  }
</script>

{#snippet cancel()}
  <Link role="button" disabled={app.busy} aria-disabled={String(app.busy)} data-testid="cancel-site" onClick={cancelSheet}>Cancel</Link>
{/snippet}
{#snippet save()}
  <Link role="button" disabled={!sheetReady()} aria-disabled={String(!sheetReady())} data-testid="save-site" onClick={() => saveSheet()}>
    <strong>{sheet.editing === null ? 'Add' : 'Save'}</strong>
  </Link>
{/snippet}

<Popup bind:this={popup} {animate} closeByBackdropClick={false} swipeToClose={false} class="pg-sheet" data-testid="site-editor"
  role="dialog" aria-modal="true" aria-labelledby="editor-title" inert={app.asking}
  onPopupOpened={opened} onPopupClose={closing} onPopupClosed={() => sheetClosed(key, popup.instance()?.el)}>
  <Page pageContent={false}>
    <Navbar outline={false} class="nc-centered" left={cancel} right={save}>
      {#snippet title()}<h2 id="editor-title" class="pg-heading">{sheet.editing === null ? 'New Site' : 'Edit Site'}</h2>{/snippet}
    </Navbar>
    <PageContent>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div onkeydown={submitKey}>
        <List inset strong dividers class="pg-fields">
          {#each fields as [field, label, placeholder, extra] (field)}
            {@const message = issue?.[0] === field ? issue[1] : null}
            <ListInput {label} type="text" {placeholder} value={sheet.values[field]} disabled={app.busy} autocorrect="off"
              spellcheck={false} {...extra} class={message ? 'pg-invalid' : undefined} data-testid={'field-' + field}
              onInput={event => edit(field, event.target.value)} {@attach described(label, message)} />
          {/each}
        </List>
        {#if issue}
          <BlockFooter class="pg-error" role="alert" data-testid="form-error">{issue[1]}</BlockFooter>
        {:else if caps.has('hostnames')}
          <BlockFooter>The folder holds the site’s index.html. A site needs a port, a hostname, or both. Separate hostnames with commas or spaces.</BlockFooter>
        {:else}
          <BlockFooter>Choose a folder and port approved by the node operator. The site is served read-only on that port.</BlockFooter>
        {/if}
      </div>
    </PageContent>
  </Page>
</Popup>
