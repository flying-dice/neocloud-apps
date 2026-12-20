<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  /** A section's pane, as on the card: its navigation above the large title,
   *  then its content. */
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { collectionTitle } from './collection.js';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { app, openEditor, setNavigation } from './dns.svelte.js';

  let { title, searchBar, navigation = true, contentClass = '', children } = $props();
</script>

{#snippet toggle()}
  <Link id="sidebar-toggle" iconOnly role="button" aria-label="DNS navigation" title="DNS navigation" aria-controls="sidebar"
    aria-expanded={String(app.navOpen)} data-action="drawer" data-testid="sidebar-toggle" onClick={() => setNavigation(true)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet addName()}
  <Link iconOnly role="button" aria-label="Add Name" title="Add Name" data-action="add" data-testid="add-name" disabled={!app.board}
    aria-disabled={String(!app.board)} onClick={event => openEditor(event.currentTarget)}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}

{#snippet heading()}<h1 id="primary-title" class="dn-title" tabindex="-1">{title}</h1>{/snippet}

<Page pageContent={false} withNavbarLarge={app.phone}>
  <Navbar outline={false} large={app.phone}
      {@attach app.phone ? collectionTitle : undefined} title={app.phone ? title : undefined}
    titleLarge={app.phone ? heading : undefined} left={navigation && !app.wide ? toggle : undefined} right={searchBar && !app.phone ? addName : undefined} />
  {#if searchBar && app.phone}
    <CollectionToolbar data-testid="names-toolbar" search={searchBar}>{@render addName()}</CollectionToolbar>
  {/if}
  <PageContent class={'dn-fill ' + contentClass}>
    {#if !app.phone}<h1 id="primary-title" class="page-title dn-title" tabindex="-1">{title}</h1>{/if}
    {@render children()}
  </PageContent>
</Page>
