<script lang="ts">
  import { onMount } from 'svelte';
  import { app, closeNote, deleteNote, deleteNotebook, keepMine, load, locked, noteById, openNote, openSheet, refresh, rescueDeleted, useTheirs } from './store.svelte.ts';
  import PlacesScreen from './PlacesScreen.svelte';
  import NotesScreen from './NotesScreen.svelte';
  import GraphScreen from './GraphScreen.svelte';
  import NoteScreen from './NoteScreen.svelte';
  import Sheets from './Sheets.svelte';
  import './alert.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, a place's notes and the note, a shell stack in each of the
  // kit's split view's columns. At rest the places are hidden; the notes' sidebar button shows them, and the note's
  // expand button hides the notes. On a phone: one stack, the places › a place's notes › the note, opening on the open
  // notebook's notes as Notes opens on the last folder. Going back clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'places') { closeNote(); app.place = null; }
    if (shown === 'notes') closeNote();
  };
  const note = $derived(app.selected == null ? undefined : noteById(app.selected));
  const graph = $derived(app.place?.kind === 'graph');

  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => { app.compact = true; };
    const expand = () => { app.compact = false; if (!app.place) app.place = { kind: 'all' }; };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // Go to Note from a hardware keyboard without leaving the keys (stories/008).
  function keys(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o' && !app.sheets.length && !locked()) {
      event.preventDefault();
      openSheet({ kind: 'goto', query: '' });
    }
  }

  // What changes elsewhere (an agent, another window) arrives every few seconds while the app is in front.
  onMount(() => {
    void load();
    const poll = setInterval(() => void refresh(), 3000);
    const back = () => { if (!document.hidden) void refresh(); };
    const leaving = (event: BeforeUnloadEvent) => { if (app.save !== 'saved' || app.conflict || app.deletedElsewhere != null) event.preventDefault(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('beforeunload', leaving);
    return () => { clearInterval(poll); document.removeEventListener('visibilitychange', back); window.removeEventListener('beforeunload', leaving); };
  });

  /** Clears the question a task later, and only if it is still the one that went: the kit dismisses an alert before it
   *  runs the answer (as UIKit does, so an answer can present another alert), and the answer needs it until then (#27). */
  const dismissed = () => { const asked = app.asking; setTimeout(() => { if (app.asking === asked) app.asking = null; }); };
  const deleting = $derived(app.asking?.kind === 'delete-note' ? noteById(app.asking.id) : undefined);
  const droppingNotebook = $derived(app.asking?.kind === 'delete-notebook' ? app.notebooks.find(n => n.id === (app.asking as { id: number }).id) : undefined);
</script>

<svelte:window onkeydown={keys} />

<nc-app data-testid="notebooks">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded || locked() ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <PlacesScreen />
        {#if app.place}
          {#if graph}<GraphScreen />{:else}<NotesScreen />{/if}
          {#if note}<NoteScreen {note} />{/if}
        {/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><PlacesScreen /></nc-stack>
      <nc-stack slot="supplementary">{#if graph}<GraphScreen />{:else}<NotesScreen />{/if}</nc-stack>
      <nc-stack slot="secondary"><NoteScreen {note} /></nc-stack>
    {/if}
  </nc-split-view-controller>

  <Sheets />

  {#if deleting}
    <notebooks-alert presented title={`Delete “${deleting.title}”?`}
      message="Links to it in other notes stay, and lead to a new, empty note. You can’t undo this."
      onactionTriggered={(event: CustomEvent<{ title: string }>) => { const id = deleting.id; app.asking = null; if (event.detail?.title === 'Delete') void deleteNote(id); }}
      ondidDismiss={dismissed}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </notebooks-alert>
  {:else if droppingNotebook}
    <notebooks-alert presented title={`Delete “${droppingNotebook.name}”?`} message="Its notes are deleted with it. You can’t undo this."
      onactionTriggered={(event: CustomEvent<{ title: string }>) => { const id = droppingNotebook.id; app.asking = null; if (event.detail?.title === 'Delete') void deleteNotebook(id); }}
      ondidDismiss={dismissed}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </notebooks-alert>
  {:else if app.conflict}
    <notebooks-alert presented title={`“${openNote()?.title ?? ''}” Changed Elsewhere`}
      message="An agent changed this note while you were writing. Keep your text and replace theirs, or use theirs and lose your unsaved changes."
      onactionTriggered={(event: CustomEvent<{ title: string }>) => { if (event.detail?.title === 'Keep Mine') void keepMine(); else useTheirs(); }}>
      <nc-alert-action title="Keep Mine"></nc-alert-action>
      <nc-alert-action title="Use Theirs"></nc-alert-action>
    </notebooks-alert>
  {:else if app.deletedElsewhere != null}
    <!-- Both answers keep the person in charge of their text; neither is a plain Cancel. -->
    <notebooks-alert presented title={`“${app.deletedElsewhere}” Was Deleted`}
      message="It was deleted somewhere else. Save what you wrote as a new note, or discard it."
      onactionTriggered={(event: CustomEvent<{ title: string }>) => void rescueDeleted(event.detail?.title === 'Save as New Note')}>
      <nc-alert-action title="Discard" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Save as New Note" action-style="cancel"></nc-alert-action>
    </notebooks-alert>
  {/if}
</nc-app>

<style>
  /* A row's separator is one device pixel (--nc-hairline), drawn by the kit as a box that tall. Chromium, at an emulated
     3x (the spec's screenshots), snaps that box to whole CSS pixels: on a row whose bottom lands on a whole pixel it
     vanishes, and elsewhere it draws three device pixels thick. A gradient in a 1 pt box is drawn at the device's own
     pixels in every engine: the same hairline, under every row. (Reported for the kit.) */
  :global(nc-row::part(separator)) { height: 1px;
    background: linear-gradient(to top, var(--nc-color-separator) var(--nc-hairline), transparent var(--nc-hairline)); }
</style>
