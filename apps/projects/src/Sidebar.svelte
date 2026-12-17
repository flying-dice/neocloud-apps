<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { collectionTitle } from './collection.js';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { contextMenu } from './contextmenu.js';
  import { app, chooseProject, projectForm, projectIssues, projectMenu, refresh, setLibrary } from './projects.svelte.js';
  import { plural, projectColour, projectGlyph } from './project.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(app.overlay && !app.wide && tall.current);
</script>

{#snippet collapsed()}<span aria-hidden="true">Projects</span>{/snippet}

{#snippet back()}
  <Link class="pj-bar-icon" role="button" aria-label="Back to project workspace" data-testid="sidebar-back"
    onclick={() => setLibrary(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}
  <h2 class="pj-bar-title" tabindex="-1" data-testid="projects-sidebar-title">Projects</h2>
{/snippet}
{#snippet add()}
  <Link class="pj-bar-icon" role="button" aria-label="New project" data-testid="new-project"
    onclick={event => projectForm(event.currentTarget)}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}

<!-- From 900 the card's docked list: Projects and its count, the plus at the pane's edge. Below, an overlay (700 to 899)
     or its own screen, with Back. -->
<aside id="projects-sidebar" class="pj-pane pj-sidebar" aria-label="Projects" data-testid="projects-sidebar">
  <Page pageContent={false} withNavbarLarge={!app.overlay}>
    <Navbar outline={false} left={drawer ? back : undefined} large={!app.overlay}
      title={!app.overlay ? collapsed : heading} titleLarge={!app.overlay ? heading : undefined}
      {@attach !app.overlay ? collectionTitle : undefined} right={app.wide || drawer ? add : undefined} />
    {#if !app.wide && !drawer}
      <CollectionToolbar>{@render add()}</CollectionToolbar>
    {/if}
    <PageContent>
      <p class="pj-count">
        {#if app.loaded}{plural(app.projects.length, 'project')}
        {:else if !app.error}<span class="skeleton-text skeleton-effect-wave" aria-hidden="true">00 projects</span>{/if}
      </p>
      <nav aria-label="Project list" data-testid="project-list">
        {#if !app.loaded && !app.error}
          <div aria-busy="true" data-testid="projects-loading">
            <p class="pj-visually-hidden" role="status">Loading projects</p>
            <List menuList={app.overlay} strong={!app.overlay} inset={!app.overlay} dividers={!app.overlay} class="pj-projects skeleton-text skeleton-effect-wave" aria-hidden="true">
              {#each ['Site refresh', 'Component library', 'Onboarding'] as name (name)}
                <ListItem title={name}>
                  {#snippet media()}<span class="skeleton-block pj-skeleton-glyph"></span>{/snippet}
                </ListItem>
              {/each}
            </List>
          </div>
        {:else if app.error && !app.projects.length}
          <EmptyState glyph="exclamationmark_triangle" title="Projects Didn’t Load" heading="h3" onAction={() => refresh()}
            actionLabel="Try Again" actionTestId="retry-projects" />
        {:else}
          <List menuList={app.overlay} strong={!app.overlay} inset={!app.overlay} dividers={!app.overlay} class="pj-projects">
            {#each app.projects as project (project.id)}
              {@const open = projectIssues(project.id).filter(issue => issue.status !== 'done').length}
              <ListItem link="#" title={project.name} after={String(open)} selected={app.overlay && app.project === project.id}
                {@attach linkClick(() => chooseProject(project.id))}
                {@attach itemLink({ role: 'button', 'aria-current': String(app.project === project.id),
                  'aria-label': `${project.name}, ${project.key}, ${open} open`, 'data-testid': 'project-' + project.key })}
                {@attach contextMenu(() => projectMenu(project))}>
                {#snippet media()}
                  <Icon f7={projectGlyph(project)} class="pj-project-glyph" style="color: {projectColour(project)}" aria-hidden="true" />
                {/snippet}
              </ListItem>
            {/each}
          </List>
        {/if}
      </nav>
    </PageContent>
  </Page>
</aside>
