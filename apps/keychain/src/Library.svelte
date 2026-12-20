<script>
  import { MediaQuery } from 'svelte/reactivity';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import KeyGlyph from './KeyGlyph.svelte';
  import IdentityLabel from './components/atoms/IdentityLabel.svelte';
  import { collapsingTitle, row, space } from './controls.js';
  import { accountList, app, chooseLibrary, items, libraryTitle, setLibraryOpen } from './keychain.svelte.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);

  let ready = $derived(app.status === 'ready' && !!app.items);
  let loading = $derived(app.status === 'ready' && !app.items && !app.banner);
</script>

<!-- Below 900 the Library is closed until it is opened: inert at once, while it slides away. -->
<aside id="library-pane" class="kc-pane kc-library" aria-labelledby="library-title" data-testid="library-pane"
  inert={!app.wide && !app.libraryOpen} {@attach collapsingTitle}>
  <Page withNavbarLarge>
    <Navbar large class="kc-bar" left={drawer ? back : undefined} title={collapsedTitle}>
      {#snippet titleLarge()}<h2 id="library-title" tabindex="-1">Keychain</h2>{/snippet}
    </Navbar>
    <nav aria-label="Library">
      <List menuList class="kc-library-list">
        <ListItem link="#" title="All Items" selected={!app.compact && !app.library}
          {@attach row({ 'aria-current': !app.compact && !app.library, 'data-testid': 'library-all-items' },
            () => chooseLibrary(''))}>
          {#snippet media()}<KeyGlyph upright size={22} />{/snippet}
          {#snippet after()}
            {#if ready}<span data-testid="count-all">{items().length}</span>{/if}
          {/snippet}
        </ListItem>
      </List>
      {#if loading}
        <!-- The accounts while the list is on its way. -->
        <section aria-busy="true" aria-labelledby="accounts-title">
          <BlockTitle class="kc-section-title"><h3 id="accounts-title">Accounts</h3></BlockTitle>
          <p class="kc-hidden" role="status">Loading accounts</p>
          <List menuList class="kc-library-list skeleton-text skeleton-effect-wave" aria-hidden="true" data-testid="accounts-skeleton">
            {#each { length: 2 } as _, index (index)}
              <ListItem title="maya@example.test">
                {#snippet media()}<Icon f7="person_crop_circle" />{/snippet}
              </ListItem>
            {/each}
          </List>
        </section>
      {:else if ready && accountList().length}
        <section aria-labelledby="accounts-title">
          <BlockTitle class="kc-section-title"><h3 id="accounts-title">Accounts</h3></BlockTitle>
          <List menuList class="kc-library-list" data-testid="accounts">
            {#each accountList() as account (account.name)}
              <ListItem link="#" selected={!app.compact && app.library === account.name}
                {@attach row({
                  'aria-current': !app.compact && app.library === account.name,
                  'aria-label': account.name + ', ' + account.count + (account.count === 1 ? ' item' : ' items'),
                  'data-testid': 'account-' + account.name,
                }, () => chooseLibrary(account.name))}>
                {#snippet media()}<Icon f7="person_crop_circle" aria-hidden="true" />{/snippet}
                {#snippet title()}<IdentityLabel text={account.name} />{/snippet}
                {#snippet after()}
                  <span>{account.count}</span>
                {/snippet}
              </ListItem>
            {/each}
          </List>
        </section>
      {/if}
    </nav>
  </Page>
</aside>

{#snippet back()}
  <!-- Below 900 the Library covers the list: its way back names where it goes. -->
  <Link id="library-back" iconOnly role="button" tabindex="0"
    aria-label={'Back to ' + libraryTitle()} data-testid="library-back" onkeydown={space}
    onclick={() => setLibraryOpen(false)}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}

<!-- Framework7 lays out a bar's buttons around its small title, which shows only when the large title scrolls
     away; screen readers have the large one. -->
{#snippet collapsedTitle()}<span aria-hidden="true">Keychain</span>{/snippet}
