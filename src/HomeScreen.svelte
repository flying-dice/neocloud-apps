<script>
  import { matching, registry } from './registry.svelte.js';
  import { clearSearch, focusSearch, leaveSearch, queryOf, search } from './home.svelte.js';
  import { front, open } from './desktop.svelte.js';
  import { appSymbol } from './uikit.js';

  /** Show Search with the icons, once the registry has answered and the Kit draws the field. */
  let { ready = false } = $props();

  const query = $derived(queryOf(search.text));
  const shown = $derived(matching(query));
  const covered = $derived(Boolean(front()));

  let results;
  let entry;
  /** The grid's height when a search began, so the field stays put while the results shrink. */
  let resultsHeight = $state(null);
  /** The visible area while the phone keyboard is open: { top, bottom } in layout pixels. */
  let visual = $state(null);
  /** The one icon in the Tab order; the arrow keys move it. */
  let roving = $state(0);

  function edit(text) {
    const next = queryOf(text);
    if (next && !query) resultsHeight = results.scrollHeight;
    search.text = text;
  }

  $effect(() => {
    query;
    roving = 0;
    if (!query) resultsHeight = null;
    if (results) results.scrollTop = 0;
  });

  function launch(id, fromKeyboard) {
    leaveSearch();
    open(id, { focusMenu: fromKeyboard });
  }

  // Consume Enter before UIKit handles it so it cannot activate the newly focused window button.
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

  // The arrow keys move between icons, as many to a row as the layout shows.
  function arrow(event) {
    const buttons = [...event.currentTarget.querySelectorAll('.home-app')];
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const nextRow = buttons.findIndex((button) => button.offsetTop !== buttons[0].offsetTop);
    const columns = nextRow < 0 ? buttons.length : nextRow;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
    if (!step) return;
    event.preventDefault();
    roving = Math.min(buttons.length - 1, Math.max(0, at + step));
    buttons[roving].focus();
  }

  // iOS may pan the whole document as well as shrinking the visible area when the keyboard opens.
  const standalone = matchMedia('(display-mode: standalone)');
  function position() {
    const viewport = window.visualViewport;
    const height = document.getElementById('app').clientHeight;
    if (!entry.matches(':focus-within') || viewport?.scale !== 1 || viewport.height >= height - 1) {
      visual = null;
      return;
    }
    const top = standalone.matches ? viewport.pageTop : viewport.offsetTop;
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
<main class="home" class:ready class:hidden={covered} inert={covered} data-testid="home-screen" onkeydown={escape}
  style:--visual-top={visual ? `${visual.top}px` : null} style:--visual-bottom={visual ? `${visual.bottom}px` : null}>
  <div class="home-results" data-testid="home-results" bind:this={results}
    style:--results-height={query && resultsHeight !== null ? `${resultsHeight}px` : null}>
    <p class="home-empty" role="status">{#if registry.loaded && !registry.apps.length}No apps yet. An app appears here when it binds this desktop's
      <code>registry</code> namespace and writes its entry. See the Apps README.{:else if registry.loaded && !shown.length}No apps match “{search.text.trim()}”.{/if}</p>
    <!-- The arrow keys rove between the icons. -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="home-grid" role="list" aria-label="Apps" data-testid="home" onkeydown={arrow}>{#each shown as app, i (app.id)}<div class="tile" role="listitem"><button type="button" class="home-app" data-app={app.id} data-testid="home-{app.id}"
        tabindex={i === roving ? 0 : -1} title={app.description} onclick={(event) => launch(app.id, event.detail === 0)}
        ><span class="app-icon" style:--icon={app.color}><ui-image-view image={appSymbol(app.icon)} point-size="32"
          rendering-mode="alwaysOriginal" aria-hidden="true"></ui-image-view></span><span class="label">{app.title}</span></button></div>{/each}</div>
  </div>
  <div class="search-entry" role="search" aria-label="Apps" bind:this={entry} onfocusin={position}
    onfocusout={() => queueMicrotask(position)}>
    <!-- A tap anywhere on the pill, its padding included, starts editing; the keyboard reaches its input directly. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <ui-search-text-field bind:this={search.field} class="home-search" data-testid="home-search" placeholder="Search apps"
      accessibility-label="Search apps" clear-button-mode="never" autocorrection-type="no" spell-checking-type="no"
      text={search.text} oneditingChanged={(event) => edit(event.detail.text)} onkeydowncapture={enter}
      onclick={focusSearch}></ui-search-text-field>
    <button type="button" class="search-clear" data-testid="search-clear" aria-label="Clear search" hidden={!search.text}
      onclick={() => { clearSearch(); focusSearch(); }}>
      <ui-image-view image="xmark.circle.fill" point-size="18" rendering-mode="alwaysOriginal" aria-hidden="true"></ui-image-view>
    </button>
  </div>
</main>

<style>
  .home {
    position: absolute; inset: calc(var(--safe-top) + var(--visual-top, 0px)) 0 var(--visual-bottom, var(--safe-bottom));
    display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 20px;
    padding: 24px max(24px, var(--safe-right)) 24px max(24px, var(--safe-left));
    transition: opacity 0.2s, transform 0.2s;
  }
  .home.hidden { opacity: 0; transform: scale(1.04); pointer-events: none; }
  .home-results {
    width: min(732px, calc(100% + 12px)); height: var(--results-height, auto); min-height: 0; padding: 6px; margin: -6px;
    overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; align-items: center;
  }
  .home-grid { display: flex; flex-wrap: wrap; gap: 26px 22px; justify-content: center; flex: none; width: 100%; }
  .home-results > :not(:empty) { margin-block-start: auto; }
  .tile { display: contents; }

  /* The launcher's own icons: the app's colour as a lit tile, its symbol in white, the title on the wallpaper. */
  .home-app {
    all: unset; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 7px; width: 96px;
    border-radius: 16px; outline-offset: 4px;
  }
  .home-app:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
  .label {
    color: #fff; font: var(--fleet-font-caption); font-weight: 500; text-align: center; text-shadow: 0 1px 3px rgb(0 0 0 / 0.4);
    max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .app-icon {
    width: 64px; height: 64px; border-radius: 15px; display: flex; align-items: center; justify-content: center;
    color: #fff; box-shadow: 0 6px 16px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.25);
    background: linear-gradient(160deg, color-mix(in srgb, var(--icon) 75%, #fff), var(--icon));
  }
  .home-app:active .app-icon { transform: scale(0.94); filter: brightness(0.9); }
  .home-empty {
    color: #fff; text-align: center; max-width: 420px; font: var(--fleet-font-subheadline);
    text-shadow: 0 1px 3px rgb(0 0 0 / 0.35); overflow-wrap: anywhere;
  }
  .home-empty code { background: rgb(0 0 0 / 0.25); padding: 1px 5px; border-radius: 5px; font: var(--fleet-font-mono-small); }

  /* Search: the Kit's field, opaque on the wallpaper with a neutral border and 22-pixel rounded ends. */
  .home:not(.ready) .search-entry { visibility: hidden; }
  .search-entry {
    position: relative; flex: none; width: min(320px, 80vw, 100%);
    --search-surface: #f5f5f7; --search-border: #82828a; --search-ink: #252529; --search-muted: #57575f;
  }
  .home-search {
    height: 44px; padding-inline: 14px 44px; border: 1px solid var(--search-border); border-radius: 22px;
    background: var(--search-surface);
    --ui-color-placeholder-text: var(--search-muted); --ui-color-secondary-label: var(--search-muted);
    --ui-color-label: var(--search-ink);
  }
  .home-search::part(background) { display: none; }
  .home-search::part(input) { font-size: 16px !important; }
  .home-search:focus-within { border-color: var(--search-muted); outline: 1px solid var(--search-muted); }
  .search-clear {
    position: absolute; inset: 0 0 0 auto; width: 44px; display: grid; place-items: center; padding: 0; border: 0;
    border-radius: 22px; background: none; color: var(--search-muted);
  }
  .search-clear:focus-visible { outline: 2px solid var(--search-muted); outline-offset: -5px; }
  @media (prefers-color-scheme: dark) {
    .search-entry { --search-surface: #29292e; --search-border: #84848c; --search-ink: #f7f7f9; --search-muted: #c4c4cc; }
  }
  @media (prefers-reduced-motion: reduce) {
    .home { transition: none; }
  }

  /* A phone, upright or on its side: only the results scroll; filtering and the keyboard leave Search at the visible
     safe edge, 12 above it, with the rows grouped at the top 18 apart. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home { justify-content: flex-start; padding-block: 24px 12px; }
    .home-results { flex: 1 1 0; height: auto; }
    .home-results > .home-grid:not(:empty) { margin-block-start: 0; gap: 18px clamp(6px, 50vw - 168px, 22px); }
    .home-app { width: min(96px, calc((100% - 12px) / 3)); }
    .label { max-width: 100%; }
    .home-empty:not(:empty) { margin-block: auto; }
    .app-icon { transition: transform 120ms ease-out, filter 120ms ease-out; }
  }
</style>
