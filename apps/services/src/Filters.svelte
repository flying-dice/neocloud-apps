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
  import { app, chooseFilter, count, filters, managerName, setFiltersOpen } from './services.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);
</script>

{#snippet collapsed()}<span aria-hidden="true">Services</span>{/snippet}

{#snippet back()}
  <Link id="filters-close" role="button" aria-label="Back to services" data-testid="filters-close"
    onClick={() => setFiltersOpen(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}
  <span class="sv-bar-title">
    {#if !app.compact}<span class="sv-tile sv-tile--small" data-tone="tint"><Icon f7="gear_alt" aria-hidden="true" /></span>{/if}
    <h2 id="filters-title" class="sv-heading" tabindex="-1" data-testid="filters-title">Services</h2>
  </span>
{/snippet}

<!-- The card's sidebar: the app's tile and name in the bar, the filters with their counts and the service manager at
     its foot. Under 900 it is the overlay (from 700) or the phone's own screen, with Back to the list. -->
<aside class="sv-pane sv-filters" id="filters" aria-label="Service filters" data-testid="filters">
  <Page pageContent={false} withNavbarLarge={app.compact}>
    <Navbar outline={false} left={drawer ? back : undefined} large={app.compact}
      title={app.compact ? collapsed : barTitle} titleLarge={app.compact ? barTitle : undefined}
      {@attach app.compact ? collectionTitle : undefined} />
    <PageContent class="sv-fill">
      <nav aria-label="Filter by state" inert={!app.inventory}>
        <List menuList={!app.compact} dividers={app.compact} inset={app.compact} strong={app.compact} class="sv-filter-list">
          {#each filters as option (option.key)}
            {@const current = !app.compact && option.key === app.filter}
            <ListItem link="#" title={option.label} after={String(count(option))} selected={current}
              onClick={() => chooseFilter(option.key)}
              {@attach itemLink({ 'data-testid': 'filter-' + option.key, 'aria-current': String(current),
                'aria-label': option.label + ', ' + count(option) })}>
              {#snippet media()}<Icon f7={option.symbol} aria-hidden="true" />{/snippet}
            </ListItem>
          {/each}
        </List>
      </nav>
      {#if managerName()}
        <p class="sv-foot" data-testid="manager">
          <Icon f7="desktopcomputer" size={15} aria-hidden="true" /><span>{managerName()}</span>
        </p>
      {/if}
    </PageContent>
  </Page>
</aside>
