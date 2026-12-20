<script>
  import { onMount, untrack } from 'svelte';
  import MarkdownIt from 'markdown-it';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { field, itemLink, linkClick } from './attachments.js';
  import { segmentKeys } from './segments.js';
  import { app, alertOpen, canSave, edited, editPage, focusSheet, forgetSheet, keyProject, leaveEditor, nameProject, newPage, notice,
    pageMenu, readerBack, reducedMotion, removeIssue, showReader, submitEditor } from './projects.svelte.js';
  import { date, find, priorities, statuses, types } from './project.js';

  /** The sheet: a Framework7 Popup for the issue, project and page forms and for reading a page. It opens when mounted
   *  and closes once the workspace has neither a form nor a page (projects.svelte.js); the workspace forgets it only once
   *  Framework7 reports it closed, so a sheet dismissed or replaced while it opens or closes never gets a late callback. */
  let { sheet } = $props();
  const key = untrack(() => sheet.key);
  const animate = !reducedMotion.matches;

  const markdown = new MarkdownIt({ html: false, breaks: true });
  let editor = $derived(app.editor);
  let page = $derived(app.reader === null ? null : find(app.pages, app.reader));
  let parent = $derived(page && find(app.pages, page.parent_id));
  let children = $derived(page ? app.pages.filter(node => node.parent_id === page.id) : []);
  let message = $derived(editor && notice(editor));
  let pageSheet = $derived(app.reader !== null || editor?.kind === 'page');
  const pickers = [['status', 'Status', statuses], ['type', 'Type', types], ['priority', 'Priority', priorities]];

  let popup;
  let closed = false;
  let fullyOpen = false;

  onMount(() => {
    f7ready(() => {
      if (!closed) popup.instance().open(animate);
    });
  });
  $effect(() => {
    if (!app.editor && app.reader === null) untrack(close);
  });

  function close() {
    if (closed) return;
    closed = true;
    const instance = popup?.instance();
    // An Escape before the first painted frame may leave no transition to finish.
    // Let Framework7 close synchronously until the opening transition has completed.
    if (instance?.opened) instance.close(animate && fullyOpen);
    else forgetSheet(key);
  }

  function opened() {
    if (app.sheet?.key !== key) return;
    app.sheet.open = true;
    focusSheet();
  }

  // A quick reopen can outlive the last popup's focus restoration. Check
  // again once the transition ends, without moving focus within the form.
  function afterOpen() {
    if (closed || app.sheet?.key !== key || (!app.editor && app.reader === null)) return;
    fullyOpen = true;
    if (!popup.instance().el.contains(document.activeElement)) focusSheet();
  }

  function closing() {
    closed = true;
    if (app.sheet?.key === key) app.sheet.open = false;
  }

  function choose(name, options, index) {
    app.editor.values[name] = Object.keys(options)[index];
    edited();
  }
</script>

<Popup inert={alertOpen()} bind:this={popup} {animate} id="editor" class={pageSheet ? 'pj-sheet pj-sheet-page' : 'pj-sheet'} role="dialog"
  aria-modal="true" aria-labelledby="editor-title" data-testid="editor" onPopupOpen={opened} onPopupOpened={afterOpen} onPopupClose={closing}
  onPopupClosed={() => forgetSheet(key)}>
  {#if editor}
    <form class="pj-sheet-form" novalidate oninput={edited} onsubmit={event => { event.preventDefault(); submitEditor(); }}>
      <Navbar outline={false} class="nc-centered">
        {#snippet left()}
          <Link role="button" data-testid="editor-cancel" onclick={leaveEditor}>{editor.back}</Link>
        {/snippet}
        {#snippet title()}<h2 id="editor-title" class="pj-bar-title">{editor.title}</h2>{/snippet}
        {#snippet right()}
          <Link role="button" class="pj-strong" disabled={!canSave(editor)} data-testid="editor-save" onclick={submitEditor}>{editor.submit}</Link>
        {/snippet}
      </Navbar>
      <!-- The form's default button: Save is a bar link, so this one gives Enter in a field implicit submission, and
           while it is disabled Enter submits nothing. Hidden from the Tab order and assistive technology. -->
      <button type="submit" class="pj-visually-hidden" tabindex="-1" aria-hidden="true" disabled={!canSave(editor)}
        data-testid="editor-submit">{editor.submit}</button>
      <div class="pj-sheet-body">
        {#if editor.kind === 'project'}
          <List strong inset dividers>
            <ListInput label="Name" type="text" name="name" value={editor.values.name} placeholder="Website"
              oninput={event => nameProject(event.target.value)} {@attach field({ 'data-testid': 'field-name', 'aria-describedby': 'editor-notice' })} />
            <ListInput label="Key" type="text" name="key" value={editor.values.key} placeholder="WEB" autocapitalize="characters"
              spellcheck="false" maxlength={5} oninput={event => keyProject(event.target.value)}
              {@attach field({ 'data-testid': 'field-key', 'aria-describedby': 'editor-notice key-hint' })} />
          </List>
          <BlockFooter id="key-hint">Issues are numbered from the key, like WEB-1.</BlockFooter>
        {:else if editor.kind === 'issue'}
          <List strong inset dividers>
            <ListInput label="Title" type="text" name="title" value={editor.values.title} placeholder="Fix the footer links"
              oninput={event => { editor.values.title = event.target.value; }}
              {@attach field({ 'data-testid': 'field-title', 'aria-describedby': 'editor-notice' })} />
          </List>
          {#each pickers as [name, label, options] (name)}
            {@const keys = Object.keys(options)}
            {@const index = keys.indexOf(editor.values[name])}
            <BlockTitle id={'picker-' + name}>{label}</BlockTitle>
            <Block>
              <Segmented strong round role="radiogroup" aria-labelledby={'picker-' + name} data-testid={'field-' + name}
                onkeydown={event => segmentKeys(event, index, keys.length, next => choose(name, options, next))}>
                {#each keys as option, at (option)}
                  <Button type="button" active={at === index} role="radio" aria-checked={String(at === index)}
                    tabindex={at === index ? 0 : -1} data-segment={at} onclick={() => choose(name, options, at)}>{options[option]}</Button>
                {/each}
              </Segmented>
            </Block>
          {/each}
          <List strong inset dividers>
            <ListInput label="Description" type="textarea" name="description" value={editor.values.description} resizable
              oninput={event => { editor.values.description = event.target.value; }}
              {@attach field({ 'data-testid': 'field-description', 'aria-describedby': 'editor-notice', rows: 5 })} />
          </List>
          {#if editor.updated}<BlockFooter>Updated {date(editor.updated)}</BlockFooter>{/if}
        {:else}
          <List strong inset dividers>
            <ListInput label="Title" type={editor.kind === 'page' ? 'textarea' : 'text'} name="title" value={editor.values.title}
              placeholder={editor.kind === 'page' ? undefined : 'Design'} resizable={editor.kind === 'page'}
              oninput={event => { editor.values.title = event.target.value; }}
              {@attach field({ 'data-testid': 'field-title', 'aria-describedby': 'editor-notice', rows: 2 })} />
            {#if editor.kind === 'page'}
              <ListInput label="Text" type="textarea" name="body" value={editor.values.body} placeholder="Start writing"
                class="pj-body-field" oninput={event => { editor.values.body = event.target.value; }}
                {@attach field({ 'data-testid': 'field-body', 'aria-describedby': 'editor-notice', rows: 14 })} />
            {/if}
          </List>
        {/if}

        <p id="editor-notice" class="pj-notice" class:pj-failed={message?.failed} role="status" data-testid="editor-notice"
          hidden={!message}>{message?.text ?? ''}</p>
        {#if editor.remove}
          <Block>
            <Button type="button" large tonal color="red" data-testid="editor-delete" onclick={removeIssue}>Delete</Button>
          </Block>
        {/if}
      </div>
    </form>
  {:else if page}
    <Navbar outline={false} class="nc-centered">
      {#snippet left()}
        <Link role="button" data-testid="reader-back" onclick={readerBack}>
          <Icon f7="chevron_left" aria-hidden="true" /><span>{parent?.title || 'Pages'}</span>
        </Link>
      {/snippet}
      {#snippet title()}<h2 id="editor-title" class="pj-bar-title">Page</h2>{/snippet}
      {#snippet right()}
        <Link role="button" data-testid="edit-page" onclick={() => editPage(page)}>Edit</Link>
        <Link class="pj-bar-icon" role="button" aria-label="Page actions" data-testid="page-actions" onclick={pageMenu}>
          <Icon f7="ellipsis_circle" aria-hidden="true" />
        </Link>
      {/snippet}
    </Navbar>
    <article class="pj-sheet-body pj-reading">
      <h1 class="pj-page-title">{page.title}</h1>
      <p class="pj-updated">Updated {date(page.updated)}</p>
      <div class="pj-prose" data-testid="page-body">{@html markdown.render(page.body)}</div>
      <section aria-labelledby="children-title">
        <BlockTitle><h2 id="children-title" class="pj-section-heading">Pages Under It</h2></BlockTitle>
        <List strong inset dividers>
          {#each children as child (child.id)}
            <ListItem link="#" title={child.title} {@attach linkClick(() => showReader(child))}
              {@attach itemLink({ role: 'button', 'aria-label': child.title, 'data-testid': 'child-page-' + child.id })} />
          {/each}
          <ListItem link="#" title="New Page Under It" noChevron {@attach linkClick(link => newPage(page, link))}
            {@attach itemLink({ role: 'button', 'aria-label': 'New Page Under It', 'data-testid': 'new-subpage' })} />
        </List>
      </section>
    </article>
  {/if}
</Popup>
