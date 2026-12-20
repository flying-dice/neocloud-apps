<script>
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import CollectionToolbar from './CollectionToolbar.svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { onMount } from 'svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import { collectionTitle } from './collection.js';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { app, closeFolders, countOf, foldersShown, openNewFolder, same, show, toggleFolders } from './notes.svelte.js';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { rowLink } from './elements.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(app.wide && !app.docked && tall.current);

  const library = [
    { glyph: 'tray', title: 'All Notes', loc: { kind: 'all' } },
    { glyph: 'trash', title: 'Recently Deleted', loc: { kind: 'deleted' } },
  ];
  let mine = $derived(app.folders.map(f => ({ glyph: 'folder', title: f.name, loc: { kind: 'folder', id: f.id } })));

  // The folders are a Framework7 Panel, docked from 900 points and a drawer over the notes below (decision 007).
  // framework7-svelte 9.4.0's Panel marks itself docked whenever the breakpoint changes, either way, and redraws that
  // class after the next open or close: from docked back to a drawer it would stay on screen. So the Panel is created
  // on this element directly, and Framework7 alone owns its classes.
  let element;
  let panel = null;
  onMount(() => {
    f7ready(f7 => {
      panel = f7.panel.create({
        el: element,
        visibleBreakpoint: 900,
        backdropEl: '[data-testid=notes-folders-scrim]',
        on: { close: closeFolders },
      });
      if (app.foldersOpen) panel.open(false);
    });
    return () => { panel?.destroy(); panel = null; };
  });
  $effect(() => {
    const open = app.foldersOpen;
    if (!panel) return;
    if (open) panel.open();
    else panel.close();
  });
</script>

{#snippet place({ glyph, title, loc })}
  {@const count = countOf(loc)}
  {@const current = same(app.loc, loc)}
  <ListItem link noChevron={app.wide} {title} selected={app.wide && current} onClick={() => show(loc)}
    {@attach rowLink({
      'aria-label': app.loading ? title : title + ', ' + count + ' note' + (count === 1 ? '' : 's'),
      'aria-current': current ? 'true' : 'false',
      'data-testid': 'notes-folder-' + (loc.id ?? loc.kind),
      tabindex: 0,
    })}>
    {#snippet media()}<Icon aria-hidden="true" f7={glyph} class="notes-folder-glyph" />{/snippet}
    {#snippet after()}{#if !app.loading}<span class="notes-folder-count">{count}</span>{/if}{/snippet}
  </ListItem>
{/snippet}

{#snippet createFolder()}
  <Link iconOnly aria-label="New Folder" data-testid="notes-new-folder" tabindex="0" onClick={() => openNewFolder()}>
    <Icon aria-hidden="true" f7="folder_badge_plus" />
  </Link>
{/snippet}

{#snippet hideFolders()}
  <Link iconOnly aria-label="Hide Folders" data-testid="notes-folders-close" tabindex="0" onClick={toggleFolders}>
    <Icon aria-hidden="true" f7={app.wide ? 'sidebar_left' : 'chevron_left'} />
  </Link>
{/snippet}

{#snippet heading()}<h2 id="folders-title" class="notes-heading" tabindex="-1">Folders</h2>{/snippet}
{#snippet collapsed()}<span aria-hidden="true">Folders</span>{/snippet}

<div bind:this={element} id="folders" class="notes-folders panel panel-left panel-cover" data-testid="notes-folders"
  inert={!foldersShown()} role="navigation" aria-labelledby="folders-title">
  <View>
    <Page pageContent={false} withNavbarLarge={!app.wide}>
      <Navbar large={!app.wide} left={drawer ? hideFolders : undefined}
        title={app.wide ? heading : collapsed} titleLarge={app.wide ? undefined : heading}
        {@attach app.wide ? undefined : collectionTitle} right={app.wide && tall.current ? createFolder : undefined} />
      {#if !app.wide || !tall.current}
        <CollectionToolbar>{@render createFolder()}</CollectionToolbar>
      {/if}
      <PageContent>
        {#if !app.loadFailed}
          {#if app.wide}<BlockTitle role="heading" aria-level="3">Library</BlockTitle>{/if}
          <List menuList={app.wide} strong={!app.wide} inset={!app.wide} dividers class="notes-places">
            {#each library as entry (entry.loc.kind)}{@render place(entry)}{/each}
          </List>
          <BlockTitle id="my-folders-title" role="heading" aria-level="3">My Folders</BlockTitle>
          {#if app.loading}
            <!-- The folders while the notes are on their way (Framework7's skeleton text), so nothing moves when they land. -->
            <div aria-busy="true" data-testid="notes-folders-loading">
              <p class="notes-visually-hidden" role="status">Loading folders</p>
              <List menuList={app.wide} strong={!app.wide} inset={!app.wide} class="notes-places skeleton-text skeleton-effect-wave" aria-hidden="true">
                {#each ['Folder name', 'Folder', 'Folder name'] as placeholder, index (index)}
                  <ListItem title={placeholder}>
                    {#snippet media()}<Icon aria-hidden="true" f7="folder" class="notes-folder-glyph" />{/snippet}
                  </ListItem>
                {/each}
              </List>
            </div>
          {:else}
            <List menuList={app.wide} strong={!app.wide} inset={!app.wide} dividers class="notes-places" aria-labelledby="my-folders-title">
              {#each mine as entry (entry.loc.id)}{@render place(entry)}{/each}
            </List>
          {/if}
        {/if}
      </PageContent>
    </Page>
  </View>
</div>
