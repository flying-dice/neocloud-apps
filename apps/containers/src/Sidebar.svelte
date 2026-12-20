<script>
  import { MediaQuery } from 'svelte/reactivity';
  import { collectionTitle } from './collection.js';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { itemLink } from './attachments.js';
  import { app, can, choose, containers, dockerPlace, placeCount, places, scopeLabel, setPrimaryOpen, stacks } from './containers.svelte.js';
  import { openConnect } from './docker-sheets.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const drawer = new MediaQuery('(700px <= width < 900px) and (height >= 500px)');
</script>

{#snippet collapsed()}<span aria-hidden="true">Containers</span>{/snippet}

{#snippet close()}
  <Link id="sidebar-close" role="button" aria-label="Close sidebar" data-testid="sidebar-close" onClick={() => setPrimaryOpen(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}
  <span class="ct-bar-title">
    {#if !app.compact}<span class="ct-tile ct-tile--small" aria-hidden="true"><Icon f7="cube_fill" /></span>{/if}
    <h2 id="sidebar-title" class="ct-heading" tabindex="-1" data-testid="sidebar-title">Containers</h2>
  </span>
{/snippet}

{#snippet place(label, symbol, count, current, onclick, testid)}
  <ListItem link="#" title={label} selected={!app.compact && current} after={String(count)} onClick={onclick}
    {@attach itemLink({ 'data-testid': testid, 'aria-current': String(current) }, count)}>
    {#snippet media()}<Icon f7={symbol} class="ct-tinted" aria-hidden="true" />{/snippet}
  </ListItem>
{/snippet}

<!-- The card's sidebar: the window's name in its bar, All Containers and the Compose stacks, a hairline, the Docker
     inventory and the recipes, and the Docker in use at its foot. Under 900 it is an overlay opened from the list's
     sidebar button. -->
<aside class="ct-pane ct-sidebar" id="sidebar" aria-label="Containers sidebar" data-testid="sidebar">
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} left={drawer.current ? close : undefined} large={app.compact}
      title={app.compact ? collapsed : barTitle} titleLarge={app.compact ? barTitle : undefined}
      {@attach app.compact ? collectionTitle : undefined} />
    <PageContent class="ct-fill">
      <nav aria-label="Sections">
        <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="ct-places">
          {@render place('All Containers', 'tray', app.rows ? containers().length : '', app.section === 'containers' && !app.stack,
            () => choose('containers'), 'nav-containers')}
        </List>
        {#if stacks().length}
          <section class="ct-stacks" aria-labelledby="stacks-title">
            <h3 id="stacks-title" class="ct-group-title">Compose Stacks</h3>
            <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="ct-places">
              {#each stacks() as stack (stack.name)}
                {@render place(stack.title, 'square_stack_3d_up', stack.size, app.section === 'containers' && app.stack === stack.name,
                  () => choose('containers', stack.name), 'nav-stack-' + stack.name)}
              {/each}
            </List>
          </section>
        {/if}
        <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="ct-places ct-places--resources">
          {#each places as option (option.key)}
            {@render place(option.label, option.symbol, placeCount(option.key), app.section === option.key,
              () => choose(option.key), 'nav-' + option.key)}
          {/each}
        </List>
      </nav>
      <footer class="ct-foot" data-testid="docker">
        <p class="ct-footnote">
          <Icon f7="desktopcomputer" size={13} aria-hidden="true" />
          <span class="ct-ellipsis" data-testid="docker-in-use">Docker on {dockerPlace()}</span>
        </p>
        {#if can('connect')}
          <Link role="button" class="ct-foot-link" data-testid="choose-docker" onClick={event => openConnect(event.currentTarget)}>
            Choose Another Docker…</Link>
        {:else}
          <p id="scope" class="ct-footnote"><span class="ct-ellipsis">{scopeLabel()}</span></p>
        {/if}
      </footer>
    </PageContent>
  </Page>
</aside>
