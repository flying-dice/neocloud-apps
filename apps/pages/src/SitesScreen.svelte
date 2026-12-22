<script lang="ts">
  import Spinner from './Spinner.svelte';
  import { configure, lines } from './content.ts';
  import { byName, dockerLabel, inPlace, lineOf, matches, placeById, problemOf, statusOf, tileOf } from './model.ts';
  import { app, askToRemove, canAdd, inFlight, openAdd, openSite, setEnabled, siteById, tryAgain } from './store.svelte.ts';
  import type { PlaceId } from './types.ts';

  // The sites, as iOS 18 Settings' Wi-Fi page lists networks: the state of the whole first, then one row per site, its
  // tile, its name and its line (addresses, or why it isn't served). Search under the bar; + top right on a phone.
  let { place }: { place: PlaceId } = $props();

  const meta = $derived(placeById(place));
  const ready = $derived(app.load === 'ready' && !!app.server);
  const shown = $derived(ready ? app.sites.filter(site => inPlace(site, place) && matches(site, app.query)).sort(byName) : []);
  const status = $derived(app.server ? statusOf(app.server, app.sites) : null);
  const problem = $derived(app.server ? problemOf(app.server, app.sites) : null);
  const busy = $derived(inFlight());
  const searching = $derived(ready && app.sites.length > 0);

  /** The screen lays out its search field when it draws; one that comes later (once the sites have loaded) or goes
   *  has it draw again (the kit's view controller doesn't watch for it: README). */
  const slotted = (search: HTMLElement) => {
    const screen = search.parentElement as (HTMLElement & { requestUpdate?: () => void }) | null;
    screen?.requestUpdate?.();
    return () => queueMicrotask(() => screen?.requestUpdate?.());
  };

  /** A full swipe to the right turns a site on or off in one step; Remove, from the left, asks first, so it has none (decision 005). */
  const NO_FULL = Symbol('pages.noFullSwipe');
  function removeAsks(section: HTMLElement & { listConfiguration?: Record<string | symbol, unknown> | null }) {
    const patch = () => {
      const config = section.listConfiguration as { trailingSwipeActionsConfigurationProvider?: (path: unknown) => { performsFirstActionWithFullSwipe: boolean } | null; [NO_FULL]?: boolean } | null;
      if (!config?.trailingSwipeActionsConfigurationProvider || config[NO_FULL]) return;
      const provide = config.trailingSwipeActionsConfigurationProvider;
      config.trailingSwipeActionsConfigurationProvider = path => {
        const swipes = provide(path);
        if (swipes) swipes.performsFirstActionWithFullSwipe = false;
        return swipes;
      };
      config[NO_FULL] = true;
    };
    section.addEventListener('pointerdown', patch, true);
    return () => section.removeEventListener('pointerdown', patch, true);
  }
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the bar, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" class:below-search={searching} class:no-button={!attributes['button-title']} {...attributes}></nc-content-unavailable-view>
{/snippet}

{#snippet statusRow(symbol: string, tint: string, title: string, detail: string, working = false)}
  <nc-row data-testid="status" {@attach configure(() => lines({ title, subtitle: detail, symbol: { name: symbol, tint }, busy: working, wrap: true, margin: 13 }))}>
    {#if working}<Spinner />{/if}
  </nc-row>
{/snippet}

<!-- The prototype keeps its list 10 pt further under the search field than the shell does (README: the design over the house look). -->
<nc-screen title={meta.title} data-screen="sites" data-testid="sites" style="--nc-search-after: 0px">
  {#if app.compact}
    <nc-bar-item system-item="add" aria-label="Add Site" data-testid="add-site" disabled={!canAdd() || undefined} onclick={openAdd}></nc-bar-item>
  {/if}
  {#if searching}
    <nc-search placeholder="Search" text={app.query} {@attach slotted} onsearch={(event: CustomEvent<{ text: string }>) => (app.query = event.detail.text)}></nc-search>
  {/if}

  {#if app.load === 'failed'}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Pages Didn’t Load', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: tryAgain })}
  {:else if app.load === 'unavailable'}
    {@render empty({ image: 'globe', text: 'Hosting Unavailable', 'secondary-text': 'This node has no way to publish sites. Whoever runs it can turn hosting on.' })}
  {:else if app.load === 'loading'}
    {@render empty({ configuration: 'loading', text: 'Loading Sites' })}
  {:else if !shown.length}
    {#if app.query.trim()}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${app.query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else if !app.sites.length}
      {@render empty({ image: 'globe', text: 'No Sites', 'secondary-text': 'Publish a folder of this machine as a site, and others on your network can read it in a browser.',
        'button-title': 'Add Site', 'button-style': 'gray', onbuttonTapped: openAdd })}
    {:else}
      {@render empty({ image: meta.symbol, text: place === 'missing' ? 'No Missing Folders' : `No Sites ${meta.title}`,
        'secondary-text': place === 'missing' ? 'Every site that is on has its folder.' : `Sites appear here when they’re ${meta.title.toLowerCase()}.` })}
    {/if}
  {:else if app.server && status}
    <nc-list>
      <!-- The server's state, where the person looks at their sites (stories 001, 009, 015). -->
      <nc-section>
        {#if problem}
          {@render statusRow('exclamationmark.triangle.fill', problem.bad ? 'systemRed' : 'systemOrange', problem.title, problem.detail)}
          <nc-row text="Try Again" action disabled={app.server.rebuilding || app.writing || undefined} data-testid="try-again" onselect={tryAgain}></nc-row>
        {:else if app.stale}
          {@render statusRow('exclamationmark.triangle.fill', 'systemOrange', 'These sites may be out of date', 'Pages couldn’t refresh them: the node didn’t answer.')}
          <nc-row text="Try Again" action data-testid="try-again" onselect={tryAgain}></nc-row>
        {:else}
          {@render statusRow(status.tone === 'good' ? 'checkmark.circle.fill' : status.tone === 'idle' ? 'circle' : 'exclamationmark.triangle.fill',
            status.tone === 'good' ? 'systemGreen' : status.tone === 'idle' ? 'secondaryLabel' : 'systemOrange',
            status.label, app.changing !== null ? `${siteById(app.changing)?.enabled ? 'Turning on' : 'Turning off'} ${siteById(app.changing)?.name ?? ''}` : dockerLabel(app.server),
            status.tone === 'working')}
        {/if}
      </nc-section>
      <nc-section header={`${shown.length} Site${shown.length === 1 ? '' : 's'}`} {@attach removeAsks}>
        {#each shown as site (site.id)}
          <nc-row accessory={app.compact ? 'chevron' : undefined} current={(!app.compact && app.selected === site.id) || undefined}
            aria-label={`${site.name}, ${lineOf(site, app.server, app.changing)}`} data-testid={'site-' + site.id} onselect={() => openSite(site.id)}
            {@attach configure(() => lines({ title: site.name, subtitle: lineOf(site, app.server!, app.changing), tile: tileOf(site, app.server!), busy: app.changing === site.id }))}>
            {#if app.changing === site.id}<Spinner />{/if}
            {#if !busy}
              <!-- Swipe right to turn the site on or off; left to remove it. Words, not symbols (decision 005). -->
              <nc-action swipe="leading" title={site.enabled ? 'Turn Off' : 'Turn On'} color={site.enabled ? 'systemGray' : 'systemBlue'}
                onselect={() => setEnabled(site.id, !site.enabled)}></nc-action>
              <nc-action swipe="trailing" title="Remove" color="systemRed" onselect={() => askToRemove(site.id, null)}></nc-action>
            {/if}
          </nc-row>
        {/each}
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* Measured against the prototype: SwiftUI sets an empty state with no button 10 pt higher than the kit centres it. */
  .centered.no-button { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 20px); }
  /* Under the search field: less its 57 pt row, and SwiftUI's 10 pt higher placement of a state with no button
     (measured: No Results for “zebra” 11 pt above where the kit centres it). */
  .centered.below-search { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 79px); }
</style>
