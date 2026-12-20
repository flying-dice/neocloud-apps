<script lang="ts">
  import { app, openMatch, openProject, retry } from './store.svelte.ts';
  import { openCount, paletteOf, search } from './model.ts';
  import Unavailable from './Unavailable.svelte';
  import TwoLines from './TwoLines.svelte';
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';

  // The first column: the projects, as Reminders' My Lists (a colour tile, the name, how much is open, a chevron), with
  // the house search on the page under the bar finding issues and pages across every project (story 007).
  const matches = $derived(search(app.workspace, app.query));
  const issues = $derived(matches.filter(match => match.item.kind === 'issue'));
  const pages = $derived(matches.filter(match => match.item.kind === 'page'));
  const ready = $derived(app.loaded && !app.failed);
  // The screen lays out its search field when it draws: one that comes later (once the projects have loaded) asks it
  // to draw again.
  const redraw = (search: HTMLElement) => { (search.closest('nc-screen') as (HTMLElement & { requestUpdate?: () => void }) | null)?.requestUpdate?.(); };
</script>

<!-- The prototype keeps its list 10 pt lower under the search field than the shell does (README: the design over the
     house look). -->
<nc-screen title="Projects" data-screen="projects" style="--nc-search-after: 0px">
  <nc-bar-item system-item="add" aria-label="New Project" data-testid="new-project" disabled={!ready || undefined}
    onclick={() => (app.newProject = true)}></nc-bar-item>
  {#if ready && app.workspace.projects.length}
    <!-- The house search: on the page's ground under the bar (STYLE-GUIDE rule 3). -->
    <nc-search placeholder="Search" data-testid="search" text={app.query} {@attach redraw}
      onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}></nc-search>
  {/if}

  {#if app.failed}
    <Unavailable image="exclamationmark.triangle" text="Projects Didn’t Load" secondary="The node didn’t answer. Check your connection, then try again."
      button="Try Again" onbutton={retry} />
  {:else if !app.loaded}
    <!-- The spinner is silent: the words are the one status read (story 022). -->
    <Unavailable loading text="Loading Projects" below={12} />
  {:else if !app.workspace.projects.length}
    <Unavailable image="folder" text="No Projects" secondary="Start a project to keep its issues and pages together."
      button="New Project" onbutton={() => (app.newProject = true)} />
  {:else if app.query.trim()}
    {#if matches.length}
      <nc-list>
        {#each [{ title: 'Issues', list: issues }, { title: 'Pages', list: pages }] as group (group.title)}
          {#if group.list.length}
            <nc-section header={group.title}>
              {#each group.list as match (match.id)}
                <nc-row aria-label={`${match.title}, ${match.detail}`} style="--two-lines-padding: 10.66px" data-testid={'match-' + match.id} onselect={() => openMatch(match)}>
                  <TwoLines title={match.title} lines={2} subtitle={match.detail} />
                </nc-row>
              {/each}
            </nc-section>
          {/if}
        {/each}
      </nc-list>
    {:else}
      <Unavailable image="magnifyingglass" text={`No Results for “${app.query.trim()}”`} secondary="Check the spelling or try a new search." />
    {/if}
  {:else}
    <!-- A list of places: white rows in a rounded group on the grey ground (STYLE-GUIDE rules 10, 11). -->
    <nc-list>
      <nc-section>
        {#each app.workspace.projects as project (project.id)}
          {@const open = openCount(app.workspace, project.id)}
          <nc-row accessory={app.compact ? 'chevron' : 'none'} aria-label={`${project.name}, ${open}`}
            current={(!app.compact && app.project === project.id) || undefined}
            data-testid={'project-' + project.key} onselect={() => openProject(project.id)}>
            <span class="project"><img class="tile" src={iconTile('folder.fill', paletteOf(project).colour)} alt="" width="29" height="29" /><span
              class="name">{project.name}</span><span class="count">{open}</span></span>
            <nc-action swipe="trailing" title="Delete" symbol="trash" destructive
              onselect={() => (app.alert = { kind: 'delete-project', id: project.id })}></nc-action>
          </nc-row>
        {/each}
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* A project as Reminders lists one: its 29 pt colour tile, its name on one line, how many issues aren't done. */
  .project { display: grid; grid-template-columns: 29px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; width: 100%; min-height: 44px;
    font: var(--nc-font-body); line-height: 22px; }
  .tile { border-radius: 6.5px; }
  .name { color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count { color: var(--nc-color-secondary-label); font-variant-numeric: tabular-nums; padding-inline-start: 8px; }
</style>
