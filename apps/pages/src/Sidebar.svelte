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
  import StatusCard from './StatusCard.svelte';
  import { itemLink } from './attachments.js';
  import { app, chooseSection, setPrimaryOpen, statusPlace } from './pages.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);

  const sections = [
    { key: 'sites', label: 'Sites', symbol: 'globe' },
    { key: 'settings', label: 'Settings', symbol: 'gear_alt' },
    { key: 'log', label: 'Server Log', symbol: 'doc_text' },
  ];
</script>

{#snippet collapsed()}<span aria-hidden="true">Pages</span>{/snippet}

{#snippet close()}
  <Link id="sidebar-close" role="button" aria-label="Close sidebar" data-testid="sidebar-close" onClick={() => setPrimaryOpen(false, true)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="sidebar-title" class="pg-heading" tabindex="-1" data-testid="pages-sidebar-title">Pages</h2>{/snippet}

<!-- The card's sidebar: the window's name in its bar, Sites, Settings and Server Log, and the server's status at its foot.
     Under 900 it is an overlay opened from the list's sidebar button. -->
<aside class="pg-pane pg-sidebar" id="sidebar" aria-label="Pages" data-testid="pages-sidebar">
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} left={drawer ? close : undefined} large={app.compact}
      title={app.compact ? collapsed : barTitle} titleLarge={app.compact ? barTitle : undefined}
      {@attach app.compact ? collectionTitle : undefined} />
    <PageContent class="pg-fill">
      <nav aria-label="Sections">
        <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="pg-sections">
          {#each sections as section (section.key)}
            {@const current = section.key === app.section}
            <ListItem link="#" title={section.label} selected={!app.compact && current}
              after={section.key === 'sites' && app.loaded ? String(app.sites.length) : undefined}
              onClick={() => chooseSection(section.key)}
              {@attach itemLink({ 'data-testid': 'nav-' + section.key, 'aria-current': String(current) },
                section.key === 'sites' && app.loaded)}>
              {#snippet media()}<Icon f7={section.symbol} aria-hidden="true" />{/snippet}
            </ListItem>
          {/each}
        </List>
      </nav>
      {#if statusPlace() === 'sidebar'}<footer class="pg-foot"><StatusCard /></footer>{/if}
    </PageContent>
  </Page>
</aside>
