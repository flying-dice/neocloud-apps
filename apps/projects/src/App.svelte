<script lang="ts">
  import { onMount } from 'svelte';
  import { app, chain, current, deleteIssue, deletePage, deleteProject, discardDraft, issueById, layoutOf, load, pageById, poppedTo, projectById } from './store.svelte.ts';
  import { descendants } from './model.ts';
  import ProjectsScreen from './ProjectsScreen.svelte';
  import ProjectScreen from './ProjectScreen.svelte';
  import ItemScreen from './ItemScreen.svelte';
  import EmptyItemScreen from './EmptyItemScreen.svelte';
  import NewProjectSheet from './NewProjectSheet.svelte';

  // As Reminders (decisions/001), laid out as iPadOS Notes (STYLE-GUIDE rule 19): Projects, a project's issues or pages,
  // and the open issue or page. On a phone, one stack: Projects › a project › an item (and the pages pushed over it). On
  // iPad, a shell stack in each of the kit's split view's columns; at rest Projects is hidden, the list's sidebar button
  // shows it, and the item's expand button hides the list. A project's board takes the window beside the hidden
  // projects instead, and an issue opens over it (decision 008).
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => poppedTo(event.detail?.screen?.dataset.screen);
  const items = $derived(chain());
  const project = $derived(current());
  const board = $derived(!app.compact && !!project && app.loaded && !app.failed && app.segment === 'issues' && layoutOf(project) === 'columns');

  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => { app.compact = false; if (app.project === null) app.project = app.workspace.projects[0]?.id ?? null; };
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split && !board) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  onMount(load);

  const deletingProject = $derived(app.alert?.kind === 'delete-project' ? projectById(app.alert.id) : undefined);
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const deletingIssue = $derived(app.alert?.kind === 'delete-issue' ? issueById(app.alert.id) : undefined);
  const deletingPage = $derived(app.alert?.kind === 'delete-page' ? pageById(app.alert.id) : undefined);
  const under = $derived(deletingPage ? descendants(app.workspace, deletingPage.id).length : 0);
  /** Clears the alert a task later, and only if it is still the one that went: the kit dismisses an alert before it
   *  runs the answer (as UIKit does, so an answer can present another alert), and the answer needs it until then (#27). */
  const close = () => { const asked = app.alert; setTimeout(() => { if (app.alert === asked) app.alert = null; }); };
  /** An alert's answer: `run` when the action at `at` was chosen, while the alert still says what it asks about. */
  const chose = (run: () => void, at = 0) => (event: CustomEvent<{ index: number }>) => {
    const asked = app.alert;
    if (event.detail?.index === at) run();
    if (app.alert === asked) app.alert = null;
  };
</script>

{#snippet itemScreens()}
  {#each items as item, index (index + ':' + JSON.stringify(item))}<ItemScreen {item} {index} />{/each}
{/snippet}

<nc-app data-testid="projects">
  {#if board}
    <!-- iPad with the board: the projects (hidden at rest, shown by the board's sidebar button) and the board, whose bar
         is the project's, ⋯ then add (rules 4 and 20: it is the rightmost panel). An issue is pushed over the board. -->
    <nc-split-view-controller preferred-display-mode="secondaryOnly" preferred-split-behavior="tile" preferred-primary-column-width="320">
      <nc-stack slot="primary"><ProjectsScreen /></nc-stack>
      <nc-stack slot="secondary" onpop={popped}>
        <ProjectScreen />
        {@render itemScreens()}
      </nc-stack>
    </nc-split-view-controller>
  {:else}
    <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
      preferred-primary-column-width="320" preferred-supplementary-column-width="375"
      display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
      {#if app.compact}
        <nc-stack slot="compact" onpop={popped}>
          <ProjectsScreen />
          {#if project}<ProjectScreen />{/if}
          {#if project}{@render itemScreens()}{/if}
        </nc-stack>
      {:else}
        <nc-stack slot="primary"><ProjectsScreen /></nc-stack>
        <nc-stack slot="supplementary"><ProjectScreen /></nc-stack>
        <nc-stack slot="secondary" onpop={popped}>
          {#if items.length}{@render itemScreens()}{:else}<EmptyItemScreen />{/if}
        </nc-stack>
      {/if}
    </nc-split-view-controller>
  {/if}

  {#if app.newProject}<NewProjectSheet />{/if}

  {#if deletingProject}
    {@const issues = app.workspace.issues.filter(i => i.project_id === deletingProject.id).length}
    {@const pages = app.workspace.pages.filter(p => p.project_id === deletingProject.id).length}
    <!-- As Reminders asks before deleting a list: an alert naming it and what goes with it. -->
    <nc-alert-controller presented preferred-style="alert" title={`Delete “${deletingProject.name}”?`}
      message={`Its ${count(issues, 'issue', 'issues')} and ${count(pages, 'page', 'pages')} are deleted with it. You can’t undo this.`}
      onactionTriggered={chose(() => deleteProject(deletingProject.id), 1)} ondidDismiss={close}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>
  {:else if deletingIssue}
    <!-- As Contacts asks before deleting a contact: an action sheet naming it. -->
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${deletingIssue.title}”?`} message="You can’t undo this."
      onactionTriggered={chose(() => deleteIssue(deletingIssue.id))} ondidDismiss={close}>
      <nc-alert-action title="Delete Issue" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if deletingPage}
    <nc-alert-controller presented preferred-style="actionSheet" title={`Delete “${app.draft?.originalTitle ?? deletingPage.title}”?`}
      message={under ? `The ${under === 1 ? 'page' : `${under} pages`} under it ${under === 1 ? 'is' : 'are'} deleted with it. You can’t undo this.` : 'You can’t undo this.'}
      onactionTriggered={chose(() => deletePage(deletingPage.id))} ondidDismiss={close}>
      <nc-alert-action title="Delete Page" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'discard-page'}
    <!-- As iOS 18 Contacts: leaving with changes asks, from the button that leaves. -->
    <nc-alert-controller presented preferred-style="actionSheet"
      onactionTriggered={chose(discardDraft)} ondidDismiss={close}>
      <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
      <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'failure'}
    <nc-alert-controller presented preferred-style="alert" title={app.alert.title} message={app.alert.message}
      onactionTriggered={close} ondidDismiss={close}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
