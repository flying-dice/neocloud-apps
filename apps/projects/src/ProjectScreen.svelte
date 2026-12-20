<script lang="ts">
  import { app, current, layoutOf, retry, setLayout, show } from './store.svelte.ts';
  import { colourVar, paletteOf } from './model.ts';
  import IssueList from './IssueList.svelte';
  import Board from './Board.svelte';
  import PageList from './PageList.svelte';
  import Unavailable from './Unavailable.svelte';
  import AddButton from './AddButton.svelte';

  // The second column (iPad) or the screen pushed over Projects (iPhone): one project. Its issues or its pages, chosen
  // under the bar; the issues by status, one after another (Reminders' sections) or side by side as a board (Reminders'
  // View as Columns); the pages as a tree (Notes' folders and subfolders).
  const project = $derived(current());
  const ready = $derived(app.loaded && !app.failed);
  const layout = $derived(layoutOf(project));
  const columns = $derived(app.segment === 'issues' && layout === 'columns');
  // The add button sits in this bar on a phone and over the iPad's board; beside the item panel otherwise (rule 20).
  const addHere = $derived(app.compact || columns);
  const SEGMENTS = [{ title: 'Issues' }, { title: 'Pages' }];
</script>

{#if project && ready}
  <nc-screen title={project.name} data-screen="project" data-testid="project">
    <!-- The project's colour tints its title, as a Reminders list's colour tints its name; the back button and ⋯ keep the
         app's tint. -->
    <span slot="title-view" class="title" style:color={colourVar(paletteOf(project).colour)}>{project.name}</span>
    {#if app.adding}
      <!-- As Reminders while a new reminder is typed: Done ends adding (it takes the add button's place). -->
      <nc-bar-item system-item="done" prominent data-testid="adding-done" onclick={() => (app.adding = false)}></nc-bar-item>
    {:else}
      <!-- The primary action is the outermost trailing item (STYLE-GUIDE rule 4), so it is written first. -->
      {#if addHere}<AddButton />{/if}
      <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
        {#if app.segment === 'issues'}
          <!-- Reminders' ⋯: one status after another, or side by side. -->
          <nc-action inline single>
            <nc-action title="View as List" symbol="list.bullet" checked={layout === 'list' || undefined} onselect={() => setLayout('list')}></nc-action>
            <nc-action title="View as Columns" symbol="rectangle.split.3x1" checked={layout === 'columns' || undefined} onselect={() => setLayout('columns')}></nc-action>
          </nc-action>
        {/if}
        <nc-action inline>
          <nc-action title="Delete Project" symbol="trash" destructive onselect={() => (app.alert = { kind: 'delete-project', id: project.id })}></nc-action>
        </nc-action>
      </nc-bar-item>
    {/if}

    <!-- Issues or pages: a segmented control on the page's ground under the bar, where the house puts search (rule 3),
         as iOS 18 puts a page's own choice of view under its bar. -->
    <div class="segments">
      <nc-segmented-control items={SEGMENTS} aria-label="Show" selected-segment-index={app.segment === 'issues' ? 0 : 1}
        data-testid="segments"
        onvalueChanged={(event: Event) => show((event.currentTarget as HTMLElement & { selectedSegmentIndex: number }).selectedSegmentIndex === 1 ? 'pages' : 'issues')}
      ></nc-segmented-control>
    </div>
    {#if app.segment === 'pages'}
      <PageList {project} />
    {:else if columns}
      <Board {project} />
    {:else}
      <IssueList {project} />
    {/if}
  </nc-screen>
{:else}
  <!-- No project to show (none yet, still loading, or they didn't load): the list column says why. -->
  <nc-screen title="Projects" data-screen="project">
    {#if app.failed}
      <Unavailable image="exclamationmark.triangle" text="Projects Didn’t Load" secondary="The node didn’t answer. Check your connection, then try again."
        button="Try Again" onbutton={retry} />
    {:else if !app.loaded}
      <Unavailable loading text="Loading Projects" />
    {:else}
      <Unavailable image="folder" text="No Projects" secondary="Start a project to keep its issues and pages together."
        button="New Project" onbutton={() => (app.newProject = true)} />
    {/if}
  </nc-screen>
{/if}

<style>
  .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* SwiftUI's segmented Picker in the top safe-area inset: 10 pt under the bar, 16 pt in, 6 pt above the list. */
  .segments { padding: 10px 16px 6px; }
  .segments nc-segmented-control { width: 100%; }
</style>
