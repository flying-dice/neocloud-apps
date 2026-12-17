<script>
  import { MediaQuery } from 'svelte/reactivity';
  import { collectionTitle } from './collection.js';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { app, navigate, setNavigation } from './telemetry.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);

  const sections = [
    { id: 'logs', title: 'Logs', glyph: 'text_alignleft' },
    { id: 'traces', title: 'Traces', glyph: 'flowchart' },
  ];
</script>

{#snippet collapsed()}<span aria-hidden="true">Telemetry</span>{/snippet}

{#snippet close()}
  <Link iconOnly role="button" id="sidebar-close" class="tl-bar-icon tl-sidebar-close" aria-label="Close sidebar"
    data-testid="sidebar-close" onclick={() => setNavigation(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}
  <h2 id="sidebar-title" class="tl-bar-title" tabindex="-1">Telemetry</h2>
{/snippet}
{#snippet nav(id, title, glyph)}
  <ListItem link="#" {title} selected={!app.compact && app.view === id}
    {@attach linkClick(() => navigate(id))}
    {@attach itemLink({ id: 'nav-' + id, role: 'button', 'data-testid': 'nav-' + id,
      'aria-current': app.view === id ? 'true' : undefined })}>
    {#snippet media()}<Icon f7={glyph} class="tl-nav-glyph" aria-hidden="true" />{/snippet}
  </ListItem>
{/snippet}

<!-- From 900 the card's docked sidebar; from 700 an overlay behind the list's sidebar button; below 700 the first screen of
     the stack (decision 002). -->
<aside id="sidebar" class="tl-pane tl-sidebar" aria-labelledby="sidebar-title" data-testid="sidebar"
  inert={!app.navOpen && !app.wide}>
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} class="tl-bar nc-centered" left={drawer ? close : undefined} large={app.compact}
      title={app.compact ? collapsed : heading} titleLarge={app.compact ? heading : undefined}
      {@attach app.compact ? collectionTitle : undefined} />
    <PageContent class="tl-sidebar-content">
      <nav aria-labelledby="activity-title">
        <BlockTitle class="tl-group-title"><h3 id="activity-title" class="tl-heading">Activity</h3></BlockTitle>
        <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="tl-nav">
          {#each sections as section (section.id)}{@render nav(section.id, section.title, section.glyph)}{/each}
        </List>
      </nav>
      <!-- Try It (story 013): its own island, as on the card. A provider without probes says so when it is opened. -->
      <List menuList inset strong class="tl-nav tl-island" aria-label="Try It">
        {@render nav('probes', 'Try It', 'play_circle')}
      </List>
      <!-- Traces are held in host memory (decision 003); logs are kept as long as the node keeps them (decision 012). -->
      <List inset strong class="tl-island tl-retention">
        <ListItem>
          {#snippet media()}<Icon f7="info_circle" class="tl-retention-glyph" aria-hidden="true" />{/snippet}
          {#snippet title()}
            {#if app.view}
              <span class="tl-retention-text">{app.capabilities.traces ? 'Stored in host memory' : 'Log retention is set by the node.'}</span>
            {:else}
              <span class="tl-retention-text skeleton-text skeleton-effect-wave" aria-hidden="true">Log retention is set by the node.</span>
            {/if}
          {/snippet}
        </ListItem>
      </List>
    </PageContent>
  </Page>
</aside>
