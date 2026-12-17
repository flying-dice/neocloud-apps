<script>
  import SiteOverview from './components/organisms/SiteOverview.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import EmptyState from './EmptyState.svelte';
  import Notice from './Notice.svelte';
  import StatusCard from './StatusCard.svelte';
  import { namedInput, nativeDisabled } from './attachments.js';
  import {
    app, askToRemove, loading, offered, onLoopbackOnly, openMenu, openSheet, selectedSite, setOn, showList,
    statusPlace,
  } from './pages.svelte.js';
  import { isOn, placeholderSites } from './site.js';

  let site = $derived(selectedSite());
  let caps = $derived(offered());
  let locked = $derived(Boolean(app.problem) || app.busy);
  const [placeholder] = placeholderSites;

  function actions(event) {
    openMenu('Site actions', [{ label: 'Remove Site', glyph: 'trash', danger: true, run: askToRemove }], event.currentTarget);
  }
</script>

{#snippet back()}
  <Link id="back-to-sites" role="button" aria-label="Back to Sites" data-testid="back-to-sites" onClick={() => showList()}>
    <Icon f7="chevron_left" aria-hidden="true" /><span>Sites</span>
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="detail-heading" class="pg-heading">Site</h2>{/snippet}
{#snippet more()}
  <Link role="button" aria-label="Site actions" aria-haspopup="menu" disabled={locked} aria-disabled={String(locked)} data-testid="site-actions" onClick={actions}>
    <Icon f7={app.compact ? 'ellipsis' : 'ellipsis_circle'} aria-hidden="true" />
  </Link>
{/snippet}

{#snippet details(site, skeleton)}
  <SiteOverview {site} {skeleton} server={app.server} problem={app.problem} onNode={!onLoopbackOnly()} />

  <List inset strong dividers class="pg-values pg-site-state" aria-label="Site state">
    {#if caps.has('switch') || skeleton}
      <ListItem title="Site is on">
        {#snippet after()}
          <Toggle class="pg-toggle" checked={isOn(site)} disabled={skeleton || locked || app.switching !== null}
            data-testid={skeleton ? undefined : 'detail-switch'} onChange={event => setOn(site, event.target.checked, event.target)}
            {@attach namedInput('Serve ' + site.name)} />
        {/snippet}
      </ListItem>
    {:else}
      <ListItem title="Site state">
        {#snippet after()}<span class="pg-state" data-testid="detail-site-state">{isOn(site) ? 'On' : 'Off'}</span>{/snippet}
      </ListItem>
    {/if}
  </List>
  {#if !skeleton && app.actionError}<p class="pg-note pg-note--error" role="alert" data-testid="action-error">{app.actionError}</p>{/if}

  <div class="pg-actions">
    <span><Button type="button" small tonal round class="pg-edit" disabled={skeleton || !caps.has('edit') || locked}
      data-testid={skeleton ? 'edit-site-loading' : 'edit-site'} onClick={event => openSheet(event.currentTarget, site)}
      {@attach nativeDisabled(skeleton || !caps.has('edit') || locked)}>
      <Icon f7="pencil" size={15} aria-hidden="true" />Edit Site
    </Button></span>
  </div>
  {#if !skeleton && (!caps.has('edit') || !caps.has('switch'))}
    <BlockFooter data-testid="detail-state-limits">
      This provider can add or remove sites. Editing and switching sites on or off are unavailable.</BlockFooter>
  {/if}
{/snippet}

<!-- The card's site: its tile, name and state, its addresses and folder, whether it is on, and Edit Site. Site actions
     (Remove Site) sit in the bar. The phone reaches it from a row, with Back to the list. -->
{#if app.section === 'sites'}
  <section id="detail" class="pg-pane pg-detail" aria-labelledby="detail-heading" data-testid="site-detail" inert={app.primaryOpen}>
    <Page pageContent={false}>
      <Navbar outline={!app.compact} left={app.compact ? back : undefined} title={barTitle} right={site ? more : undefined} />
      <PageContent class="pg-fill" aria-busy={loading() ? 'true' : undefined}>
        {#if statusPlace() === 'detail'}<StatusCard /><Notice />{/if}
        {#if loading()}
          <!-- While the first read is on its way: the first site's heading, groups and Edit Site as skeletons in the boxes
               they then take. -->
          <div class="skeleton-text" aria-hidden="true" inert>{@render details(placeholder, true)}</div>
        {:else if !site}
          <EmptyState glyph="globe" heading="h3" title="No Site Selected" message="Choose a site to see its details."
            data-testid="detail-empty" />
        {:else}
          <!-- In a block of its own, as the skeleton is, so its groups' margins fall as Framework7 sets them -->
          <div>{@render details(site, false)}</div>
        {/if}
      </PageContent>
    </Page>
  </section>
{/if}
