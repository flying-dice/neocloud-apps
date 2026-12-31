<script lang="ts">
  import { tick } from 'svelte';
  import { NCContextMenuConfiguration, action, menu } from '@neocloud/kit';
  import ItemRow from './ItemRow.svelte';
  import { tile } from './Tile.svelte';
  import {
    ADD_TITLE, STATE_SYMBOL, STATE_TINT, STATE_TITLE, TILE, PLACE_SYMBOL, count, imageTitle, isStack, isUp, megabytes,
    placeSymbol, placeTitle, recipeSummary, runState, uses,
  } from './model.ts';
  import {
    app, busyWith, can, canAdd, cancelPull, containersIn, dangling, duplicateContainer, newContainer, open, retry, shares,
    stackAction, toggle, restart, unusedVolumes,
  } from './store.svelte.ts';
  import type { ContainerRow, PlaceId } from './types.ts';

  // The open place's items, as a Files location lists its files: a plain list on the white ground, each item's picture,
  // its name over a grey line, and the count at the foot. Search sits on the page under the bar (rule 3). A container
  // starts or stops by a leading swipe or its touch-and-hold menu (decision 004).
  const place: PlaceId = $derived(app.place ?? 'all');
  const shared = $derived(shares(place));
  let query = $state('');
  const needle = $derived(query.trim().toLowerCase());
  const matches = (...texts: (string | null | undefined)[]) => !needle || texts.some(text => text?.toLowerCase().includes(needle));

  const containers = $derived(containersIn(place));
  const shownContainers = $derived(containers.filter(c => matches(c.name, c.image)));
  const images = $derived(app.images.filter(i => matches(i.name, i.digest)));
  const volumes = $derived(app.volumes.filter(v => matches(v.name)));
  const networks = $derived(app.networks.filter(n => matches(n.name, n.subnet)));
  const recipes = $derived(app.recipes.filter(r => matches(r.name)));
  const pull = $derived(place === 'images' ? app.pulls[0] : undefined);
  const shownCount = $derived(place === 'images' ? images.length + (pull ? 1 : 0) : place === 'volumes' ? volumes.length
    : place === 'networks' ? networks.length : place === 'recipes' ? recipes.length : shownContainers.length);

  /** The count at the foot, as Files' "12 items". */
  const foot = $derived(place === 'images' ? `${count(app.images.length, 'image')}, ${megabytes(app.images.reduce((sum, i) => sum + i.size, 0))}`
    : place === 'volumes' ? count(app.volumes.length, 'volume') : place === 'networks' ? count(app.networks.length, 'network')
    : place === 'recipes' ? count(app.recipes.length, 'recipe')
    : `${count(containers.length, 'container')}, ${containers.filter(c => runState(c.state) === 'running').length} running`);

  const selected = (kind: string, id: string) => !app.compact && app.selection?.kind === kind && app.selection.id === id;

  // What a prune removed is said at the foot, and the list scrolls the foot into view as it is said (decision 009).
  let footElement: HTMLElement | undefined = $state();
  $effect(() => { if (app.freed && footElement) tick().then(() => footElement?.scrollIntoView({ block: 'end' })); });

  /** A container's touch-and-hold menu (decision 004): Start or Stop, Restart, Duplicate, Remove…; only what this node's
   *  Docker shares (story 025). With none of it there is no menu, and a hold opens the container as a tap does. The list
   *  presents it for the row held, as a collection view does: the list stays in place, the row lifts, and the hold never
   *  also opens the row. */
  function containerMenus(list: HTMLElement & { contextMenuProvider?: ((cell: HTMLElement) => NCContextMenuConfiguration | null) | null }) {
    list.contextMenuProvider = (cell) => {
      const id = cell.dataset.container;
      const row = id ? app.containers.find(c => c.id === id) : undefined;
      if (!row || (!can('control') && !can('change'))) return null;
      return new NCContextMenuConfiguration({ actionProvider: () => {
        const up = isUp(runState(row.state));
        return menu({ children: [
          ...(can('control') ? [
            action({ title: up ? 'Stop' : 'Start', image: up ? 'square.fill' : 'play.fill', handler: () => toggle(row.id) }),
            action({ title: 'Restart', image: 'arrow.clockwise', attributes: up ? [] : ['disabled'], handler: () => restart(row.id) }),
          ] : []),
          ...(can('change') ? [
            action({ title: 'Duplicate', image: 'plus.square.on.square', handler: () => duplicateContainer(row.id) }),
            menu({ options: ['displayInline'], children: [
              action({ title: 'Remove…', image: 'trash', attributes: ['destructive'], handler: () => (app.alert = { kind: 'remove-container', id: row.id }) }),
            ] }),
          ] : []),
        ] });
      } });
    };
    return () => { list.contextMenuProvider = null; };
  }

  const pruneTitle = $derived(place === 'images' ? 'Remove Dangling Images…' : 'Remove Unused Volumes…');
  const pruneDisabled = $derived(place === 'images' ? !dangling().length : !unusedVolumes().length);
  const stackName = $derived(isStack(place) ? place.slice(6) : '');
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" class:unsearched={!shared && !app.failed} {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype's search field sits close under the bar (README: the design over the house look), and stays there as
     the list scrolls under it. -->
<nc-screen title={placeTitle(place)} ground="plain" data-screen="place" data-testid="place" style="--nc-search-after: -1px"
  hides-search-bar-when-scrolling="false">
  <!-- The first trailing item is the outermost: the place's + at the edge (on a phone; on iPad it is in the item's
       panel, rule 20), ⋯ beside it. -->
  {#if app.compact && canAdd(place)}
    <nc-bar-item system-item="add" aria-label={ADD_TITLE[place]} data-testid="add"
      onclick={() => (place === 'all' ? newContainer() : place === 'images' ? (app.sheet = { kind: 'pull', reference: '' })
        : place === 'volumes' ? (app.sheet = { kind: 'volume', name: '', driver: 'local', labels: [] })
        : place === 'networks' ? (app.sheet = { kind: 'network', name: '', driver: 'bridge', subnet: '', gateway: '', internal: false, attachable: false, labels: [] })
        : (app.sheet = { kind: 'recipe', original: { name: '', dockerfile: '' }, name: '', dockerfile: '' }))}></nc-bar-item>
  {/if}
  {#if isStack(place) && (can('control') || can('change'))}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
      {#if can('control')}
        <nc-action title="Start Stack" symbol="play.fill" onselect={() => stackAction(stackName, 'start')}></nc-action>
        <nc-action title="Stop Stack" symbol="square.fill" onselect={() => stackAction(stackName, 'stop')}></nc-action>
        <nc-action title="Restart Stack" symbol="arrow.clockwise" onselect={() => stackAction(stackName, 'restart')}></nc-action>
      {/if}
      {#if can('change')}
        <nc-action inline title="">
          <nc-action title="Remove Stack…" symbol="trash" destructive onselect={() => (app.alert = { kind: 'remove-stack', stack: stackName })}></nc-action>
        </nc-action>
      {/if}
    </nc-bar-item>
  {:else if (place === 'images' || place === 'volumes') && shared}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
      <nc-action title={pruneTitle} symbol="trash" destructive disabled={pruneDisabled || undefined}
        onselect={() => (app.alert = { kind: place === 'images' ? 'prune-images' : 'prune-volumes' })}></nc-action>
    </nc-bar-item>
  {/if}
  {#if shared}
    <nc-search placeholder="Search" onsearch={(event: CustomEvent<{ text: string }>) => (query = event.detail.text)}></nc-search>
  {/if}

  {#if app.failed}
    <!-- The node didn't answer (story 025): not the same as Docker being unreachable, nor as an empty Docker. -->
    {@render empty({ image: 'exclamationmark.triangle', text: 'Containers Didn’t Load', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: retry })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading' })}
  {:else if !shared && app.unsupported !== null}
    <!-- The host gives apps no Docker: said with its reason, not shown as an empty or failing one (story 025). -->
    {@render empty({ image: placeSymbol(place), text: `${place === 'all' ? 'Containers' : placeTitle(place)} Aren’t Available`, 'secondary-text': app.unsupported })}
  {:else if !shared}
    <!-- A place this node's Docker doesn't share says so where the person looks for it (story 025). -->
    {@render empty({ image: placeSymbol(place), text: `${placeTitle(place)} Aren’t Shared`,
      'secondary-text': `This node’s Docker doesn’t share its ${placeTitle(place).toLowerCase()} with Containers. The node’s operator decides what it shares.` })}
  {:else if !shownCount && !(place === 'images' && app.cancelledPull)}
    {#if needle}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else if place === 'all'}
      {@render empty({ image: PLACE_SYMBOL.all, text: 'No Containers', 'secondary-text': 'Containers you create, or start with Compose, appear here.',
        ...(can('change') ? { 'button-title': 'New Container', 'button-style': 'gray', onbuttonTapped: () => newContainer() } : {}) })}
    {:else}
      {@render empty({ image: placeSymbol(place), text: `No ${placeTitle(place)}` })}
    {/if}
  {:else}
    <nc-list appearance="plain" {@attach containerMenus}>
      <nc-section>
        {#if place === 'all' || isStack(place)}
          {#each shownContainers as row (row.id)}
            {@const state = runState(row.state)}
            {@const busy = busyWith(row)}
            <nc-row aria-label={row.name} current={selected('container', row.id) || undefined} data-testid={'container-' + row.id}
              data-container={row.id} onselect={() => open({ kind: 'container', id: row.id })}>
              <ItemRow symbol={STATE_SYMBOL[state]} color={STATE_TINT[state]} weight="bold" label={busy ? 'Changing' : STATE_TITLE[state]} busy={!!busy} title={row.name}
                detail={busy === 'stop' ? 'Stopping…' : busy === 'start' ? 'Starting…' : `${row.image} · ${row.status}`} chevron={app.compact} />
              {#if can('control')}
                <!-- One step, nothing asked (decision 004): a full swipe from the leading edge starts or stops. -->
                <nc-action swipe="leading" title={isUp(state) ? 'Stop' : 'Start'} symbol={isUp(state) ? 'square.fill' : 'play.fill'}
                  color={isUp(state) ? 'systemGray' : 'systemGreen'} onselect={() => toggle(row.id)}></nc-action>
              {/if}
              {#if can('change')}
                <nc-action swipe="trailing" title="Remove" symbol="trash" destructive onselect={() => (app.alert = { kind: 'remove-container', id: row.id })}></nc-action>
              {/if}
            </nc-row>
          {/each}
        {:else if place === 'images'}
          {#if pull}
            <!-- The pull in progress, first (story 012), with Cancel (story 023). -->
            <nc-row selectable="false" aria-label={`Pulling ${pull.reference}`}>
              <span class="pull">
                <img class="tile" src={tile(PLACE_SYMBOL.images, TILE.images, 30, 'semibold')} width="30" height="30" alt="" />
                <span class="pulling"><span>Pulling {pull.reference}</span>
                  <nc-progress-view progress={pull.progress} aria-label="Pull progress"></nc-progress-view></span>
                <span class="percent">{Math.round(pull.progress * 100)}%</span>
                <button type="button" class="cancel" aria-label="Cancel Pull" onclick={(event) => { event.stopPropagation(); cancelPull(pull.reference); }}>
                  <nc-image-view image="xmark.circle.fill" tint-color="secondaryLabel" point-size="20" aria-hidden="true"></nc-image-view>
                </button>
              </span>
            </nc-row>
          {:else if app.cancelledPull}
            <!-- A cancelled pull says so where it was (story 023, rule 18). -->
            <nc-row selectable="false" aria-label={`${app.cancelledPull}, Pull cancelled`}>
              <ItemRow symbol={PLACE_SYMBOL.images} color={TILE.dangling} title={app.cancelledPull} detail="Pull cancelled" dim />
            </nc-row>
          {/if}
          {#each images as image (image.id)}
            {@const detail = `${megabytes(image.size)} · ${image.created} · ${uses(image.containers.length)}`}
            <nc-row aria-label={`${imageTitle(image)}, ${detail}`} current={selected('image', image.id) || undefined} data-testid={'image-' + image.id}
              onselect={() => open({ kind: 'image', id: image.id })}>
              <ItemRow symbol={PLACE_SYMBOL.images} color={image.name ? TILE.images : TILE.dangling} title={imageTitle(image)} dim={!image.name}
                {detail} chevron={app.compact} />
            </nc-row>
          {/each}
        {:else if place === 'volumes'}
          {#each volumes as volume (volume.name)}
            {@const detail = `${volume.driver} · ${volume.created} · ${uses(volume.containers.length)}`}
            <nc-row aria-label={`${volume.name}, ${detail}`} current={selected('volume', volume.name) || undefined} data-testid={'volume-' + volume.name}
              onselect={() => open({ kind: 'volume', id: volume.name })}>
              <ItemRow symbol={PLACE_SYMBOL.volumes} color={TILE.volumes} title={volume.name} {detail} chevron={app.compact} />
            </nc-row>
          {/each}
        {:else if place === 'networks'}
          {#each networks as network (network.name)}
            {@const detail = [network.driver, network.subnet ?? '', count(network.containers.length, 'container')].filter(Boolean).join(' · ')}
            <nc-row aria-label={`${network.name}, ${detail}`} current={selected('network', network.name) || undefined} data-testid={'network-' + network.name}
              onselect={() => open({ kind: 'network', id: network.name })}>
              <ItemRow symbol={PLACE_SYMBOL.networks} color={TILE.networks} title={network.name} {detail} chevron={app.compact} />
            </nc-row>
          {/each}
        {:else}
          {#each recipes as recipe (recipe.id)}
            <nc-row aria-label={`${recipe.name}, ${recipeSummary(recipe)}`} current={selected('recipe', String(recipe.id)) || undefined}
              data-testid={'recipe-' + recipe.id} onselect={() => open({ kind: 'recipe', id: String(recipe.id) })}>
              <ItemRow symbol={PLACE_SYMBOL.recipes} color={TILE.recipes} title={recipe.name} detail={recipeSummary(recipe)} spinning={!!recipe.building} chevron={app.compact} />
            </nc-row>
          {/each}
        {/if}
      </nc-section>
    </nc-list>
    {#if !needle}
      <div class="foot" role="note" aria-label={[foot, app.freed].filter(Boolean).join(', ')} aria-live="polite" bind:this={footElement}>
        <p>{foot}</p>{#if app.freed}<p>{app.freed}</p>{/if}
      </div>
    {/if}
  {/if}
</nc-screen>


<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
  /* Without search, as SwiftUI sets ContentUnavailableView there: about 12 pt above the middle (measured). */
  .centered.unsearched { position: relative; top: -12px; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* The count at the foot of the list, as Files' "12 items", and under it what a prune just removed. */
  .foot { scroll-margin-bottom: env(safe-area-inset-bottom, 0px); display: grid; gap: 1px; padding: 17px 16px; text-align: center; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .foot p { margin: 0; }
  .pull { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto auto; column-gap: 12px; align-items: center; width: 100%; padding: 14px 0; }
  .pull .tile { border-radius: 7px; }
  .pulling { display: grid; gap: 6px; font: var(--nc-font-body); color: var(--nc-color-label); white-space: nowrap; overflow: hidden; }
  .pulling span { overflow: hidden; text-overflow: ellipsis; }
  .percent { font: var(--nc-font-subheadline); font-variant-numeric: tabular-nums; color: var(--nc-color-secondary-label); }
  .cancel { display: grid; place-items: center; width: 23px; height: 23px; padding: 0; border: 0; background: none; cursor: pointer; }
</style>
