<script>
  import { isLoaded, matching, registry } from './registry.svelte.js';
  import { clearSearch, focusSearch, leaveSearch, queryOf, search } from './home.svelte.js';
  import { front, open } from './desktop.svelte.js';
  import AppGrid from './components/organisms/AppGrid.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Searchbar from 'framework7-svelte/components/searchbar.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';

  /** `ready` once Framework7 is set up; `retry` loads the registry again after a failed first load. */
  let { ready = false, retry = () => {} } = $props();
  /** Search stays hidden before the first answer. From then on it shows, disabled while there is nothing to search: a
   *  failed first load or an empty registry. */
  const searchShown = $derived(ready && registry.status !== 'loading');
  const searchEnabled = $derived(isLoaded() && registry.apps.length > 0);
  $effect(() => {
    if (!search.field) return;
    search.field.disabled = !searchEnabled;
    if (!searchEnabled) search.field.blur();
  });
  /** What Home says in place of the grid: loading, failed, offline, an empty registry or no matches; else nothing. */
  const homeState = $derived.by(() => {
    if (!ready) return null;
    if (!isLoaded()) return registry.status;
    if (!registry.apps.length) return 'none';
    return shown.length ? null : 'unmatched';
  });
  /** The grid reserves the registry's rows only while it has apps to filter; a status card sizes itself. */
  const reserveRows = $derived(homeState === null || homeState === 'unmatched');
  let retrying = $state(false);
  async function tryAgain() {
    retrying = true;
    try { await retry(); } finally { retrying = false; }
  }

  const query = $derived(queryOf(search.text));
  const shown = $derived(matching(query));
  const covered = $derived(Boolean(front()));

  let results;
  let entry;
  /** The grid's height when a search began, so the field stays put while the results shrink. */
  let resultsHeight = $state(null);
  /** The visible area while the phone keyboard is open: { top, bottom } in layout pixels. */
  let visual = $state(null);
  function edit(text) {
    const next = queryOf(text);
    if (next && !query) resultsHeight = results.scrollHeight;
    search.text = text;
  }

  $effect(() => {
    query;
    if (!query) resultsHeight = null;
    if (results) results.scrollTop = 0;
  });

  // Keep the keyboard and the result in place through mouse-down. On iOS the
  // synthesized click otherwise lands on a grid that has already moved.
  function keepSearch(event) {
    if (document.activeElement === search.field) event.preventDefault();
  }

  function launch(id, fromKeyboard) {
    leaveSearch();
    open(id, { focusMenu: fromKeyboard });
  }

  $effect(() => {
    search.field = entry.querySelector('input[type="search"]');
    return () => { search.field = null; };
  });

  // Consume Enter as it reaches the field, so it cannot also activate the newly focused window button.
  function enter(event) {
    if (event.key !== 'Enter') return;
    event.stopPropagation();
    if (event.isComposing) return;
    event.preventDefault();
    if (shown.length) launch(shown[0].id, true);
  }

  function escape(event) {
    if (event.key !== 'Escape' || !search.text) return;
    event.preventDefault();
    clearSearch();
    focusSearch();
  }

  // iOS may pan the whole document as well as shrinking the visible area when the keyboard opens.
  function position() {
    const viewport = window.visualViewport;
    const height = document.getElementById('app').clientHeight;
    if (!entry.matches(':focus-within') || viewport?.scale !== 1 || viewport.height >= height - 1) {
      visual = null;
      return;
    }
    const top = viewport.offsetTop;
    visual = { top, bottom: Math.max(0, height - viewport.height - top) };
  }

  $effect(() => {
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    window.addEventListener('scroll', position);
    return () => {
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      window.removeEventListener('scroll', position);
    };
  });
</script>

<!-- Escape clears a search from the field or a result. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<main class="home" class:search-shown={searchShown} class:hidden={covered} inert={covered} data-testid="home-screen" onkeydown={escape}
  style:--visual-top={visual ? `${visual.top}px` : null} style:--visual-bottom={visual ? `${visual.bottom}px` : null}>
  <div class="home-results" class:reserve-rows={reserveRows} data-testid="home-results" bind:this={results}
    style:--results-height={query && resultsHeight !== null ? `${resultsHeight}px` : null}
    style:--rows={Math.max(1, Math.ceil(registry.apps.length / 6))}>
    <!-- Home states sit on a solid card, never as text on the wallpaper. The live region announces each. -->
    <Block strong inset class="home-card {homeState ? '' : 'idle'}" data-testid="home-state" data-state={homeState ?? ''}>
      {#if homeState === 'loading'}<Preloader size={28} aria-hidden="true" />{/if}
      {#if homeState && homeState !== 'loading'}
        <Icon f7={{ offline: 'wifi_slash', failed: 'exclamationmark_triangle', none: 'square_grid_3x2', unmatched: 'search' }[homeState]}
          size={44} aria-hidden="true" />
      {/if}
      <p class="home-empty" role="status">{#if homeState === 'loading'}Loading apps{:else if homeState === 'offline'}<strong>You’re Offline</strong>
        Open apps stay loaded. Connect, then try again.{:else if homeState === 'failed'}<strong>Couldn’t Load Apps</strong>
        The app list didn’t arrive. Open apps stay loaded.{:else if homeState === 'none'}<strong>No Apps Yet</strong>
        Apps appear here when they’re installed on this NeoCloud node.{:else if homeState === 'unmatched'}<strong>No Results for “{search.text.trim()}”</strong>
        Check the spelling or try a new search.{/if}</p>
      {#if homeState === 'failed' || homeState === 'offline'}
        <Button fill large round type="button" class="home-retry" data-testid="home-retry" tabindex="0" disabled={retrying}
          onclick={tryAgain}>Try Again</Button>
      {/if}
    </Block>
    <AppGrid {shown} {query} {keepSearch} {launch} />
  </div>
  <div class="search-entry" role="search" aria-label="Apps" bind:this={entry} onfocusin={position}
    onfocusout={() => queueMicrotask(position)}>
    <!-- Framework7's inline Searchbar; the launcher filters the grid itself. Its own Clear is a pointer-only span, so a
         Framework7 Button takes its place, in the Tab order with a 44-pixel target. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="search-field" oninput={(event) => edit(event.target.value)} onkeydowncapture={enter}>
      <Searchbar inline customSearch backdrop={false} disableButton={false} clearButton={false} class="home-search"
        data-testid="home-search" placeholder="Search apps" autocomplete="off" autocorrect="off" autocapitalize="off"
        spellcheck="false" value={search.text} />
    </div>
    {#if search.text}
      <Button type="button" class="search-clear" data-testid="search-clear" aria-label="Clear search" tabindex="0"
        onclick={() => { clearSearch(); focusSearch(); }}>
        <Icon f7="xmark_circle_fill" size={18} aria-hidden="true" />
      </Button>
    {/if}
  </div>
</main>

<style>
  .home {
    position: absolute; inset: calc(var(--safe-top) + var(--visual-top, 0px)) 0 var(--visual-bottom, var(--safe-bottom));
    display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 12px;
    padding: 24px max(24px, var(--safe-right)) 24px max(24px, var(--safe-left));
    transition: opacity 0.2s, transform 0.2s;
  }
  /* Wider screens, as SwiftUI: the results area reserves the whole registry's rows (each the icon plus 60), so the
     group neither jumps as results filter nor moves Search; the rows start at its top. */
  @media not ((width < 700px) or ((height < 500px) and (pointer: coarse))) {
    .home { padding-block: 24px 12px; }
    .home .home-results.reserve-rows { height: max(236px, calc(var(--rows) * 132px + (var(--rows) - 1) * 18px)); }
    .home-results :global(.home-grid:not(:empty)) { margin-block-start: 0; }
  }
  .home.hidden { opacity: 0; transform: scale(1.04); pointer-events: none; }
  .home-results {
    width: min(720px, calc(100% + 12px)); height: var(--results-height, auto); min-height: 0; padding: 6px; margin: -6px;
    overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; align-items: center;
  }
  /* A solid system card that fits its content, centred where the grid would be. */
  .home-results :global(.home-card) {
    --f7-block-inset-border-radius: 24px;
    flex: none; box-sizing: border-box; width: min(420px, 100%); max-height: 100%; overflow-y: auto; margin: auto 0 0;
    padding: 40px 32px;
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .home-results :global(.home-card.idle) { display: none; }
  .home-empty { margin: 0; text-align: center; overflow-wrap: anywhere; color: var(--f7-text-color); }
  .home-empty strong { display: block; font-weight: 600; margin-block-end: 6px; }
  .home-results :global(.home-card .icon) { color: var(--f7-text-color); opacity: 0.6; }
  /* Auto width; dark appearance puts black ink on the light blue fill (white would fall under 3:1). */
  .home-results :global(.home-retry) { width: auto; min-height: 44px; padding-inline: 24px; margin-top: 8px; }
  :global(.dark) .home-results :global(.home-retry) { --f7-button-fill-text-color: #000; }
  .search-entry:has(input:disabled) { opacity: 0.55; }

  /* Search: Framework7's inline Searchbar with a neutral border and 22-pixel rounded ends, set through its theme
     variables. The input keeps Framework7's own backdrop filter, and only its fill becomes a
     tint (white 65 % light, black 50 % dark) with primary ink, the placeholder at 75 %. The wrapper adds no filter.
     Reduce Transparency and Increase Contrast keep the opaque baseline field. The glass edge stays off. */
  .home:not(.search-shown) .search-entry { visibility: hidden; }
  .search-entry {
    position: relative; flex: none; width: min(420px, 100%);
    --search-surface: rgb(255 255 255 / 0.65); --search-border: #82828a; --search-ink: #1c1c1e;
    --search-muted: rgb(28 28 30 / 0.75); --search-icon: var(--search-ink);
  }
  /* Framework7 layers the Searchbar's parts; they stay in one stacking context, under Clear. */
  .search-field { position: relative; z-index: 0; }
  .search-entry :global(.home-search) {
    --f7-searchbar-input-bg-color: var(--search-surface);
    --f7-searchbar-input-border-width: 1px;
    --f7-searchbar-input-border-color: var(--search-border);
    --f7-searchbar-inline-input-height: 48px;
    --f7-searchbar-inline-input-border-radius: 22px;
    --f7-searchbar-inline-input-font-size: var(--f7-font-size);
    --f7-searchbar-input-extra-padding-right: 32px;
    --f7-searchbar-input-text-color: var(--search-ink);
    --f7-searchbar-placeholder-color: var(--search-muted);
    --f7-searchbar-search-icon-color: var(--search-icon);
    --f7-glass-shadow: none;
  }
  .search-entry :global(.home-search.searchbar-focused) {
    --f7-searchbar-input-border-color: var(--search-muted);
  }
  .search-entry :global(.home-search input) { font-family: var(--f7-font-family); line-height: var(--f7-line-height); }
  .search-entry :global(.home-search input:focus-visible) { outline: 1px solid var(--search-muted); }
  .search-entry :global(.search-clear) {
    position: absolute; inset: 2px 2px auto auto; width: 44px; height: 44px; min-width: 0; padding: 0; border-radius: 22px;
    color: var(--search-icon); background: none; z-index: 1;
  }
  .search-entry :global(.search-clear:focus-visible) { outline: 2px solid var(--search-muted); outline-offset: -5px; }
  @media (prefers-color-scheme: dark) {
    .search-entry {
      --search-surface: rgb(0 0 0 / 0.5); --search-border: #84848c; --search-ink: #f7f7f9; --search-muted: rgb(247 247 249 / 0.75);
    }
  }
  /* The approved opaque field, whenever transparency is reduced or contrast increased. */
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    .search-entry { --search-surface: #f5f5f7; --search-ink: #252529; --search-muted: #57575f; --search-icon: var(--search-muted); }
  }
  @media (prefers-reduced-transparency: reduce) and (prefers-color-scheme: dark), (prefers-contrast: more) and (prefers-color-scheme: dark) {
    .search-entry { --search-surface: #29292e; --search-ink: #f7f7f9; --search-muted: #c4c4cc; }
  }
  @media (prefers-reduced-motion: reduce) {
    .home { transition: none; }
  }

  /* A phone, upright or on its side: only the results scroll; filtering and the keyboard leave Search at the visible
     safe edge, 12 above it, with the rows grouped at the top 18 apart. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home { justify-content: flex-start; padding-block: 24px 12px; }
    .home-results { flex: 1 1 0; height: auto; }
    .home-results :global(.home-card) { margin-block: auto; }
  }
</style>
