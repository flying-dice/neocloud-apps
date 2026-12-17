<script>
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import CollectionToolbar from './CollectionToolbar.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import CollectionSearch from './CollectionSearch.svelte';
  import Availability from './Availability.svelte';
  import CredentialList from './components/molecules/CredentialList.svelte';
  import Unavailable from './Unavailable.svelte';
  import { app, can, choose, libraryTitle, load, noResults, openSheet, search, setLibraryOpen, summary, visible } from './keychain.svelte.js';
  import { collapsingTitle, inner, space } from './controls.js';

  let ready = $derived(app.status === 'ready');
  let rows = $derived(visible());
  let heading = $derived(ready ? libraryTitle() : 'All Items');

  function clearSearch() {
    search('');
    document.querySelector('#items-pane .kc-search input')?.focus();
  }
</script>

<section id="items-pane" class="kc-pane kc-items" aria-labelledby="items-title" data-testid="items-pane" inert={app.libraryOpen} {@attach collapsingTitle}>
  <Page class="nc-collection" pageContent={false} withNavbarLarge>
    <Navbar large class="kc-bar" left={app.wide ? undefined : toggle} title={collapsedTitle} right={!app.compact && ready && can('add') ? plus : undefined}>
      {#snippet titleLarge()}<h1 id="items-title" tabindex="-1">{heading}</h1>{/snippet}
    </Navbar>

    {#if ready && app.compact && (app.items || can('add'))}
      <CollectionToolbar>
        {#if app.items}{@render searchBar()}{/if}
        {#if can('add')}{@render plus()}{/if}
      </CollectionToolbar>
    {/if}
    <PageContent>
      {#if ready && app.items}
        {#if app.compact || app.items.length || app.query}
          <div class="kc-list-header">
            <p class="nc-count" data-testid="count">{summary()}</p>
            {#if !app.compact}{@render searchBar()}{/if}
          </div>
        {/if}
        {#if app.banner}
          <Block role="alert" data-testid="banner">
            <p>{app.banner}</p>
            <Button type="button" tabindex="0" data-testid="list-retry" onclick={() => load()}>Retry</Button>
          </Block>
        {/if}
        {#if !app.items.length && !app.query.trim()}
          <Unavailable glyph="key" title="No Items" data-testid="empty"
            text="Items you add appear here: a password to keep, or one this machine has already." />
        {:else if !rows.length}
          <Unavailable glyph="search" title="No Results" text={noResults()} data-testid="no-results" />
        {:else}
          <CredentialList {rows} title={heading} compact={app.compact} selection={app.selection} {choose} />
        {/if}
      {:else if ready && !app.banner}
        <!-- The list's count, search and rows while the keychain opens. -->
        <div class="kc-list-header skeleton-text skeleton-effect-wave" aria-hidden="true">
          <p class="nc-count">6 items</p>
          {#if !app.compact}
            <div class="kc-search-field nc-search-inset" inert>
              <CollectionSearch form={false} init={false} clearButton={false}
                class="kc-search" placeholder="Search items" />
            </div>
          {/if}
        </div>
        <div aria-busy="true">
          <p class="kc-hidden" role="status" data-testid="loading">Opening the keychain</p>
          <List mediaList inset={app.compact} strong={app.compact} dividers class="kc-item-list nc-records skeleton-text skeleton-effect-wave" aria-hidden="true" data-testid="list-skeleton">
            {#each { length: 6 } as _, index (index)}
              <ListItem title="service.example.test" subtitle="account@example.test">
                {#snippet media()}<span class="kc-tile-skeleton skeleton-block"></span>{/snippet}
              </ListItem>
            {/each}
          </List>
        </div>
      {:else if ready}
        <Unavailable glyph="exclamationmark_triangle" title="Keychain Didn’t Open" text={app.banner} role="alert" data-testid="load-failed"
          actionLabel="Retry" actionTestId="list-retry" onAction={() => load()} />
      {:else if app.compact}
        <!-- Below 700 the availability status continues this pane under its heading (story 014). -->
        <Availability />
      {/if}
    </PageContent>
  </Page>
</section>

{#snippet toggle()}
  <Link id="library-open" iconOnly role="button" tabindex="0" aria-label="Open Library"
    aria-controls="library-pane" aria-expanded={app.libraryOpen ? 'true' : 'false'} data-testid="library-open"
    onkeydown={space} onclick={() => setLibraryOpen(true)}>
    <Icon f7={app.compact ? 'chevron_left' : 'sidebar_left'} aria-hidden="true" />
  </Link>
{/snippet}

{#snippet searchBar()}
  <div class="kc-search-field" class:nc-search-inset={!app.compact} oninput={event => search(event.target.value)} role="none">
    <CollectionSearch form={false} clearButton={false}
      class="kc-search" data-testid="search" placeholder="Search items" autocomplete="off" autocorrect="off"
      autocapitalize="off" spellcheck="false" value={app.query}
      {@attach inner('input', { 'aria-label': 'Search items', maxlength: 200 })} />
    {#if app.query}
      <Button type="button" class="kc-search-clear" aria-label="Clear search" tabindex="0" data-testid="search-clear"
        onclick={clearSearch}>
        <Icon f7="xmark_circle_fill" size={17} aria-hidden="true" />
      </Button>
    {/if}
  </div>
{/snippet}

{#snippet plus()}
  <Link id="add-item" iconOnly role="button" tabindex="0" aria-label="Add Item" data-testid="add-item"
    onkeydown={space} onclick={openSheet}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}

<!-- Framework7 lays out a bar's buttons around its small title, which shows only when the large title scrolls
     away; screen readers have the large one. -->
{#snippet collapsedTitle()}<span aria-hidden="true">{heading}</span>{/snippet}
