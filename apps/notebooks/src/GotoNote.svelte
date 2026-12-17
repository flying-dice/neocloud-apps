<script>
  import { onMount, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import CollectionSearch from './CollectionSearch.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { itemLink, searchField } from './attachments.js';
  import { forgetGoto, gotoMatches, makeNoteTitled, markGotoClosing, openNoteById, reducedMotion, returnFocus } from './workspace.svelte.js';

  /** Go to Note (Ctrl or ⌘ O, and the notes' More menu): a Framework7 Popup with a search field over the best matches,
   *  and Make “…” for a title no note has. Enter in the field takes the first match. */
  let { goto } = $props();
  const { key, opener } = untrack(() => ({ ...goto }));
  const animate = !reducedMotion.matches;

  let popup;
  let body;
  let text = $state('');
  let closed = false;
  const matches = $derived(gotoMatches(text));

  onMount(() => {
    f7ready(() => {
      if (!closed) popup.instance().open(animate);
    });
  });

  function opened() {
    body?.querySelector('input').focus();
  }

  function closing() {
    closed = true;
    markGotoClosing(key);
    returnFocus(opener, popup.instance().el);
  }

  // Leaves Go to Note for an existing note or for a new one with the typed title.
  function leave(next) {
    if (closed) return;
    popup.instance()?.close();
    next();
  }
  const choose = id => leave(() => openNoteById(id));
  const make = title => leave(() => makeNoteTitled(title));

  // Enter in the search field takes the first match. A focused result row keeps its own Enter.
  function enter(event) {
    if (event.key !== 'Enter' || event.isComposing || event.target.tagName !== 'INPUT') return;
    event.preventDefault();
    const [first] = matches.candidates;
    if (first) choose(first.id);
    else if (matches.create) make(matches.create);
  }
</script>

<Popup bind:this={popup} {animate} class="nb-goto" data-testid="dialog" aria-label="Go to Note" role="dialog" aria-modal="true"
  onPopupOpen={opened} onPopupClose={closing} onPopupClosed={() => forgetGoto(key)}>
  <Navbar title="Go to Note" outline={false}>
    {#snippet right()}<Link role="button" popupClose>Cancel</Link>{/snippet}
  </Navbar>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="nb-goto-body" bind:this={body} oninput={event => { text = event.target.value; }} onkeydown={enter}>
    <CollectionSearch clearButton={false} placeholder="Find or make a note"
      autocomplete="off" {@attach searchField({ label: 'Find or make a note', maxLength: 120 })} />
    {#if matches.candidates.length || matches.create}
      <List inset strong dividers>
        {#each matches.candidates as note (note.id)}
          <ListItem link="#" title={note.title} onclick={event => { event.preventDefault(); choose(note.id); }} {@attach itemLink({ 'data-testid': 'goto-result' })} />
        {/each}
        {#if matches.create}
          <ListItem link="#" title={'Make “' + matches.create + '”'} onclick={event => { event.preventDefault(); make(matches.create); }}
            {@attach itemLink({ 'data-testid': 'goto-create' }, matches.create)} />
        {/if}
      </List>
    {:else}
      <BlockFooter>No notes yet</BlockFooter>
    {/if}
  </div>
</Popup>
