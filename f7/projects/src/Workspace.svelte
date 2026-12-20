<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import EmptyState from './EmptyState.svelte';
  import Board from './Board.svelte';
  import IssueList from './IssueList.svelte';
  import PageList from './PageList.svelte';
  import { segmentKeys } from './segments.js';
  import { app, current, issueForm, newPage, projectForm, projectIssues, refresh, setLibrary, setTab } from './projects.svelte.js';
  import { projectColour, projectTileGlyph, statuses, tabs } from './project.js';

  let project = $derived(current());
  let issues = $derived(project ? projectIssues(project.id) : []);
  let open = $derived(issues.filter(issue => issue.status !== 'done').length);
  let pages = $derived(app.tab === 'Pages');
  const add = trigger => (pages ? newPage(null, trigger) : issueForm(null, trigger));
</script>

{#snippet toggle()}
  <Link class="pj-bar-icon" role="button" aria-label="Project list" aria-controls="projects-sidebar"
    aria-expanded={String(app.sidebarOpen)} data-testid="sidebar-toggle" onclick={() => setLibrary(true)}>
    <Icon f7={!app.overlay ? 'chevron_left' : 'sidebar_left'} aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}<h2 class="pj-bar-title">Projects</h2>{/snippet}
{#snippet compactAdd()}
  <Link class="pj-bar-icon" role="button" aria-label={pages ? 'New page' : 'Add issue'} data-testid="compact-add"
    onclick={event => add(event.currentTarget)}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}

<!-- A project has a parent list and an add action. With no project, the workspace is the root.
     Omit both navbar slots so Framework7 draws no empty glass buttons. -->
<section class="pj-pane pj-main" aria-label="Project workspace" inert={app.sidebarOpen && app.overlay}>
  <Page pageContent={false}>
    {#if !app.wide}
      <Navbar outline={false} left={project ? toggle : undefined} title={barTitle} right={project && app.overlay ? compactAdd : undefined} class="nc-centered" />
    {/if}
    {#if project && !app.overlay}
      <CollectionToolbar>{@render compactAdd()}</CollectionToolbar>
    {:else if !app.wide && !project && app.loaded && !app.error}
      <CollectionToolbar>
        <Link iconOnly role="button" aria-label="New project" data-testid="new-project-empty"
          onclick={event => projectForm(event.currentTarget)}>
          <Icon f7="plus" aria-hidden="true" />
        </Link>
      </CollectionToolbar>
    {/if}
    <PageContent id="workspace">
      {#if app.error && app.projects.length}
        <p class="pj-warning" role="alert" data-testid="workspace-error">{app.error}
          <Button type="button" small class="pj-inline-button" data-testid="retry-workspace" onclick={() => refresh()}>Try Again</Button></p>
      {/if}
      {#if !app.loaded && !app.error}
        <!-- Framework7's skeleton: the heading, the view selector and the lanes in their own boxes, so the board does
             not move when it lands -->
        <div aria-busy="true" data-testid="workspace-loading">
          <p class="pj-visually-hidden" role="status">Loading the board</p>
          <div class="pj-header skeleton-effect-wave" aria-hidden="true">
            <div class="pj-heading">
              <span class="pj-tile skeleton-block"></span>
              <div class="pj-heading-text">
                <p class="pj-title skeleton-text">Site refresh</p>
                <p class="pj-subtitle skeleton-text">WEB · 3 open · 1 done</p>
              </div>
            </div>
            <span class="pj-views pj-view-skeleton skeleton-block"></span>
          </div>
          <div class="pj-board skeleton-effect-wave" aria-hidden="true">
            {#each Object.values(statuses) as title (title)}
              <div class="pj-lane">
                <p class="pj-lane-header"><span class="skeleton-text">{title}</span></p>
                <div class="pj-cards">
                  {#each [0, 1] as card (card)}<span class="skeleton-block pj-card-skeleton"></span>{/each}
                </div>
              </div>
            {/each}
          </div>
        </div>
      {:else if !project}
        {#if app.error}
          <EmptyState glyph="exclamationmark_triangle" title="Projects Didn’t Load" message={app.error} heading="h1"
            onAction={() => refresh()} actionLabel="Try Again" actionTestId="retry-workspace" />
        {:else}
          <EmptyState glyph="square_grid_2x2" title="No Projects" heading="h1" />
        {/if}
      {:else}
        <header class="pj-header">
          <div class="pj-heading">
            <span class="pj-tile" style="--pj-tone: {projectColour(project)}">
              <Icon f7={projectTileGlyph(project)} size={22} aria-hidden="true" />
            </span>
            <div class="pj-heading-text">
              <h1 class="pj-title" tabindex="-1" data-testid="project-title">{project.name}</h1>
              <p class="pj-subtitle">{project.key}{'  ·  '}{open} open{'  ·  '}{issues.length - open} done</p>
            </div>
            <Button type="button" fill round large class="pj-add" aria-label={pages ? 'New Page' : 'Add Issue'} data-testid="wide-add"
              onclick={event => add(event.currentTarget)}>
              <Icon f7="plus" size={13} aria-hidden="true" /><span class="pj-add-label">{pages ? 'New Page' : 'Add Issue'}</span>
            </Button>
          </div>
          <Segmented strong round class="pj-views" role="tablist" aria-label="Project view" data-testid="project-tabs"
            onkeydown={event => segmentKeys(event, tabs.indexOf(app.tab), tabs.length, setTab)}>
            {#each tabs as name, index (name)}
              <Button type="button" active={app.tab === name} role="tab" aria-selected={String(app.tab === name)}
                tabindex={app.tab === name ? 0 : -1} data-segment={index} data-testid={'project-view-' + name.toLowerCase()}
                onclick={() => setTab(index)}>{name}</Button>
            {/each}
          </Segmented>
        </header>
        {#if app.tab === 'Board'}
          <Board {issues} />
        {:else if app.tab === 'Issues'}
          <IssueList {issues} />
        {:else}
          <PageList {project} />
        {/if}
      {/if}
    </PageContent>
  </Page>
</section>
