<script lang="ts">
  import { onMount } from 'svelte';
  import './symbols.ts';
  import { FOLDER_NAME_LIMIT, clip, folderName, titleOf } from './model.ts';
  import { addFolder, app, compose, deleteFolder, deleteForever, follow, load, notePopped, notesWithText, openPlace, retryAndLeave, save, summaryOf, undoDelete } from './store.svelte.ts';
  import FoldersScreen from './FoldersScreen.svelte';
  import ListScreen from './ListScreen.svelte';
  import NoteScreen from './NoteScreen.svelte';
  import type { Alert } from './types.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): Folders, the notes and the note, a shell stack in each of the kit's
  // split view's columns. At rest Folders is hidden (the list's sidebar button shows it) and no note is open; the note's
  // expand button gives it the whole window (story 015). On a phone: one stack, Folders › a place's notes › a note,
  // opening on All Notes with Folders behind its back button (decision 008).
  const shown = $derived(app.note && !app.held ? app.note : null);

  /** The phone's back button or edge swipe took a screen away: the state follows. */
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const screen = event.detail?.screen?.dataset.screen;
    if (screen === 'folders') openPlace(null);
    if (screen === 'list') void notePopped();
  };

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once.
  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => { app.compact = false; if (app.place === null) openPlace('all'); };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    if (!app.compact && app.place === null) openPlace('all');
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // Command-N starts a note; Command-Z after a delete puts the note back (outside a text field, whose own undo it is).
  function keys(event: KeyboardEvent) {
    if (!(event.metaKey || event.ctrlKey) || app.alert) return;
    const key = event.key.toLowerCase();
    const typing = (event.target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable]');
    if (key === 'n') { event.preventDefault(); void compose(); }
    else if (key === 'z' && !event.shiftKey && !typing) { event.preventDefault(); void undoDelete(); }
  }

  onMount(() => {
    void load();
    const stop = follow();
    const blur = () => { if (app.draft !== null && !app.saveFailed) void save(); };
    addEventListener('blur', blur);
    addEventListener('pagehide', blur);
    return () => { stop(); removeEventListener('blur', blur); removeEventListener('pagehide', blur); };
  });

  /** The alert's field takes the keyboard as it shows, as UIKit's first text field does (the kit does so only from
   *  present(), not for an alert shown by its `presented` attribute). */
  const firstResponder = (field: HTMLElement & { becomeFirstResponder?: () => void }) => {
    requestAnimationFrame(() => requestAnimationFrame(() => field.becomeFirstResponder?.()));
  };

  /** Clears the alert when it is still the one that went (not one shown in its place since). */
  // The kit dismisses an alert before it runs the answer (as UIKit does, so an answer can present another alert), so a
  // dismissal clears the alert a task later, after the answer, and only if the answer hasn't put up another (#26).
  const dismissed = (alert: Alert) => () => setTimeout(() => { if (app.alert === alert) app.alert = null; });
  const forever = (id: number) => titleOf(app.note?.id === id ? app.note.text : summaryOf(id)?.title ?? '');
  const moving = (n: number) => n === 0 ? 'The folder is empty.' : n === 1 ? 'Its note will move to Recently Deleted.' : `Its ${n} notes will move to Recently Deleted.`;
  function named(event: CustomEvent<{ text?: string }>, alert: Extract<Alert, { kind: 'new-folder' }>) {
    const field = event.target as HTMLElement & { text: string };
    const text = event.detail?.text ?? field.text ?? '';
    // At most 60 characters can be typed: a longer name is prevented, not refused (story 005).
    const kept = clip(text, FOLDER_NAME_LIMIT);
    if (kept !== text) field.text = kept;
    alert.name = kept;
  }
</script>

<svelte:window onkeydown={keys} />

<nc-app data-testid="notes">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <FoldersScreen top={app.place === null} />
        {#if app.place !== null}<ListScreen top={!shown} />{/if}
        {#if app.place !== null && shown}<NoteScreen note={shown} top />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><FoldersScreen /></nc-stack>
      <nc-stack slot="supplementary"><ListScreen /></nc-stack>
      <nc-stack slot="secondary">
        {#if shown}
          {#key shown.id}<NoteScreen note={shown} top />{/key}
        {:else}
          <!-- Compose sits top right of the rightmost panel, open note or not (rule 20). -->
          <nc-screen title="" ground="plain" data-screen="none">
            <nc-bar-item system-item="compose" aria-label="New Note" data-testid="compose" disabled={app.place === 'deleted' || undefined} onclick={compose}></nc-bar-item>
            <nc-content-unavailable-view class="centered" image="note.text" text="No Note Open" secondary-text="Choose a note, or start a new one."></nc-content-unavailable-view>
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  <!-- The questions, one at a time, each the kit's alert (Patterns › Name In Alert, Confirm Delete). -->
  {#if app.alert?.kind === 'new-folder'}
    {@const alert = app.alert}
    <nc-alert-controller presented title="New Folder" message="Enter a name for this folder." data-testid="alert-new-folder"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const { name } = alert; app.alert = null; if (event.detail?.index === 1) void addFolder(name); }}
      ondidDismiss={dismissed(alert)}>
      <nc-text-field placeholder="Name" accessibility-label="Name" text={alert.name} autocapitalization-type="words" {@attach firstResponder}
        oneditingChanged={(event: CustomEvent<{ text?: string }>) => named(event, alert)}></nc-text-field>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Save" preferred is-enabled={alert.name.trim() ? 'true' : 'false'}></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'name-taken'}
    {@const alert = app.alert}
    <!-- Files' words on iOS 18.6: the sentence alone, with OK, which goes back to the name to change it (decision 004). -->
    <nc-alert-controller presented title={alert.problem}
      onactionTriggered={() => { const { name } = alert; app.alert = { kind: 'new-folder', name }; }} ondidDismiss={dismissed(alert)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'delete-folder'}
    {@const alert = app.alert}
    <nc-alert-controller presented title={`Delete “${folderName(alert.id, app.folders)}”?`} message={moving(notesWithText(alert.id))}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const { id } = alert; app.alert = null; if (event.detail?.index === 1) void deleteFolder(id); }}
      ondidDismiss={dismissed(alert)}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'delete-forever'}
    {@const alert = app.alert}
    <!-- Files' Delete Now on iOS 18.6 asks this way (decision 003). -->
    <nc-alert-controller presented title={`Are you sure you want to delete “${forever(alert.id)}”?`}
      message="This note will be deleted immediately. You can’t undo this action."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const { id } = alert; app.alert = null; if (event.detail?.index === 1) void deleteForever(id); }}
      ondidDismiss={dismissed(alert)}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'leave-unsaved'}
    {@const alert = app.alert}
    <nc-alert-controller presented title="This Note Isn’t Saved" message="Your text is still in the note. Try saving it again before you leave it."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const { then } = alert; app.alert = null; if (event.detail?.index === 1) void retryAndLeave(then); else app.held = false; }}
      ondidDismiss={dismissed(alert)}>
      <nc-alert-action title="Stay" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Try Again"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    {@const alert = app.alert}
    <nc-alert-controller presented title={alert.title} message={alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={dismissed(alert)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  /* In the middle of the note's panel, as the prototype's ContentUnavailableView (measured: 12 pt above the panel's
     middle on the iPad). */
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 24px); }
</style>
