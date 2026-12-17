<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import StatusDot from './StatusDot.svelte';
  import { itemLink } from './attachments.js';
  import { app, navigate, sections, setNavigation } from './dns.svelte.js';
  import { serverStatus } from './dns.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const drawer = $derived(!app.phone && !app.wide);

  let status = $derived(app.board && serverStatus(app.board.server, app.board.settings.port, app.serverBusy));
</script>

{#snippet close()}
  <Link id="sidebar-close" iconOnly role="button" aria-label="Back to DNS" title="Back to DNS" data-action="close-drawer"
    data-testid="sidebar-close" onClick={() => setNavigation(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}

<!-- The card's sidebar: DNS over Overview (with the server's status sentence), Names, Log and Settings. From 700 to 899
     it is an overlay opened from the list's round button; under 700 it is the stack's first pane, its rows with
     chevrons. -->
<aside id="sidebar" class="dn-pane dn-sidebar" aria-label="DNS sidebar" data-testid="sidebar"
  inert={!app.board || (!app.navOpen && !app.wide)} aria-busy={app.board ? undefined : 'true'}>
  <Page pageContent={false}>
    <Navbar outline={false} left={drawer ? close : undefined} />
    <PageContent>
      <h2 id="sidebar-title" class="page-title dn-title" tabindex="-1">DNS</h2>
      <nav aria-label="Sections">
        <List menuList={!app.compact} inset={app.compact} strong={app.compact} dividers={app.compact} class="dn-sections">
          {#each sections as section (section.id)}
            {@const current = !app.compact && app.section === section.id}
            <ListItem link="#" title={section.title} selected={current} onClick={() => navigate(section.id)}
              {@attach itemLink({ id: 'nav-' + section.id, 'data-testid': 'nav-' + section.id,
                'aria-current': current ? 'true' : undefined }, status?.text)}>
              {#snippet media()}<Icon f7={section.symbol} aria-hidden="true" />{/snippet}
              {#snippet footer()}
                {#if section.id === 'overview'}
                  {#if status}
                    <!-- Overview's status sentence wraps under its title, beside its dot (story 001). -->
                    <span class="dn-status" data-testid="sidebar-status"><StatusDot tone={status.tone} /><span>{status.text}</span></span>
                  {:else}
                    <span class="dn-status skeleton-text" aria-hidden="true">Answering on port 53</span>
                  {/if}
                {/if}
              {/snippet}
            </ListItem>
          {/each}
        </List>
      </nav>
    </PageContent>
  </Page>
</aside>
