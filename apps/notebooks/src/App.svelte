<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { current, filtered, notebook, start, state } from './workspace.svelte.js';
  import Library from './Library.svelte';
  import NoteList from './NoteList.svelte';
  import Reader from './Reader.svelte';
  import Menu from './Menu.svelte';
  import GotoNote from './GotoNote.svelte';

  let notes = $derived(filtered());
  let note = $derived(current());
  let listTitle = $derived(state.filter === 'bookmarks' ? 'Bookmarked' :
    state.filter.startsWith('#') ? state.filter : (notebook()?.name ?? 'All Notes'));
  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     Bar titles sit at the leading edge, as on the iPad
     card; the iPhone reader centres its own (Reader.svelte). The menus and Go to Note are the App's direct children, where
     Framework7 opens its modals. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }} popover={{ closeOnEscape: true }}
  popup={{ closeOnEscape: true }}>
  <main class="nb-workspace" class:show-primary={state.libraryOpen} class:show-detail={state.showNote || state.filter === 'graph'}>
    <Library />
    <NoteList {notes} title={state.search.trim() ? 'Search' : listTitle} />
    <Reader {note} />
    <button class="nb-scrim" type="button" data-action="sidebar" aria-label="Close Library" tabindex="-1"></button>
  </main>
  {#if state.menu}
    {#key state.menu.key}<Menu menu={state.menu} />{/key}
  {/if}
  {#if state.goto}
    {#key state.goto.key}<GotoNote goto={state.goto} />{/key}
  {/if}
</F7App>
