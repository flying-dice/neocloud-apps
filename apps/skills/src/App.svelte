<script lang="ts">
  import { onMount } from 'svelte';
  import { app, closeEditor, closeSkill, deleteFile, deleteSkill, load } from './store.svelte.ts';
  import LibraryScreen from './LibraryScreen.svelte';
  import ListScreen from './ListScreen.svelte';
  import SkillScreen from './SkillScreen.svelte';
  import FileScreen from './FileScreen.svelte';
  import FormSheet from './FormSheet.svelte';
  import Editor from './Editor.svelte';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the Library, the list of skills and the open skill, a shell stack in
  // each of the kit's split view's columns. At rest the Library is hidden; the list's sidebar button shows it, and the
  // skill's expand button hides the list. On a phone: one stack, Library › the list › the skill › a file. Going back
  // clears what was open, so the screen shown matches the state.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'library') { app.place = null; closeSkill(); }
    if (shown === 'list') closeSkill();
    if (shown === 'skill') app.file = null;
  };
  const secondaryPopped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    if (event.detail?.screen?.dataset.screen === 'skill') app.file = null;
  };

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once. Expanded, the skill has the whole window.
  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => { app.compact = true; app.expanded = false; };
    const expand = () => { app.compact = false; app.place ??= { kind: 'all' }; };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // After the app reconnects to its node, or comes back to the front, the list is current (story 001).
  onMount(() => {
    load();
    const visible = () => { if (document.visibilityState === 'visible') load(); };
    addEventListener('online', load as () => void);
    document.addEventListener('visibilitychange', visible);
    return () => { removeEventListener('online', load as () => void); document.removeEventListener('visibilitychange', visible); };
  });

  /** Where a question asked from ⋯ points on iPad: the open skill's or file's ⋯. */
  const more = (testid: 'more' | 'file-more') => document.querySelector(`nc-stack[slot="secondary"] [data-testid="${testid}"]`) as HTMLElement | null;
  const cancelButton = () => document.querySelector('[data-testid="editor-cancel"]') as HTMLElement | null;
</script>

<nc-app data-testid="skills">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="320"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <LibraryScreen />
        {#if app.place}<ListScreen />{/if}
        {#if app.place && app.selected !== null}<SkillScreen />{/if}
        {#if app.place && app.skill && app.file !== null}<FileScreen />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><LibraryScreen /></nc-stack>
      <nc-stack slot="supplementary"><ListScreen /></nc-stack>
      <nc-stack slot="secondary" onpop={secondaryPopped}>
        {#key app.selected}
          <SkillScreen />
          {#if app.skill && app.file !== null}<FileScreen />{/if}
        {/key}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.form}<FormSheet />{/if}
  {#if app.editor}<Editor />{/if}

  {#if app.alert?.kind === 'delete-skill'}
    {@const { skill, name } = app.alert}
    <!-- Asked first, from ⋯ (on iPad, a popover from it), as Contacts asks before deleting a contact. -->
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${name}”?`} source={more('more')}
      message="Agents given this skill earlier keep their copy. You can’t undo this."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) deleteSkill(skill); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'delete-skill') app.alert = null; }}>
      <nc-alert-action title="Delete Skill" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'delete-file'}
    {@const { skill, file, path } = app.alert}
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${path}”?`} source={more('file-more')}
      message="Agents given this skill earlier keep their copy. You can’t undo this."
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { if (event.detail?.index === 0) deleteFile(skill, file); else app.alert = null; }}
      ondidDismiss={() => { if (app.alert?.kind === 'delete-file') app.alert = null; }}>
      <nc-alert-action title="Delete File" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'discard'}
    <!-- As the prototype and iOS 18 Contacts ask: an action sheet, so each choice has the whole width. -->
    <nc-alert-controller presented preferred-style="actionSheet" title="Are you sure you want to discard your changes?" source={cancelButton()}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { app.alert = null; if (event.detail?.index === 0) closeEditor(); }}
      ondidDismiss={() => { if (app.alert?.kind === 'discard') app.alert = null; }}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'notice'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={() => (app.alert = null)} ondidDismiss={() => { if (app.alert?.kind === 'notice') app.alert = null; }}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  /* A row's separator, drawn as the kit's hairline at the foot of a 1 pt box rather than as a box a hairline tall: a box
     that thin vanishes when the browser snaps it to whole points at a row's fractional position (Chromium at a 3x device
     scale drew it for rows ending .5–.83 pt past a point, not for the others). Belongs in the kit's list cell (reported). */
  :global(nc-row::part(separator)) {
    height: 1px;
    background: linear-gradient(to top, var(--nc-color-separator) var(--nc-hairline), transparent var(--nc-hairline));
  }
</style>
