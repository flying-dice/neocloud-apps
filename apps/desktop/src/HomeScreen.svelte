<script>
  import { matching, registry } from './registry.svelte.js';
  import { fullHeight, keyboardShowing } from './keyboard.js';
  import { clearSearch, focusSearch, leaveSearch, queryOf, search } from './home.svelte.js';
  import { front, open } from './desktop.svelte.js';
  import AppGrid from './components/organisms/AppGrid.svelte';
  import Glyph from './components/atoms/Glyph.svelte';
  import { phone } from './viewport.svelte.js';

  /** Show Search with the icons, once the registry has answered. */
  let { ready = false } = $props();

  const query = $derived(queryOf(search.text));
  const shown = $derived(matching(query));
  const covered = $derived(Boolean(front()));

  let entry;
  let results;
  /** How much of the bottom of the screen the keyboard covers while Search has focus, in layout pixels; null with no
   *  keyboard. (An installed app shrinks the window for the keyboard, so it can show and cover nothing of it.) */
  let keyboard = $state(null);
  /** The page's height with no keyboard: the tallest the window has been at this width. An installed app reports a
   *  shorter window while it loads (812 of 874) and settles without a resize event, so look again once it has. */
  let pageHeight = $state(fullHeight());
  /** How far down iOS has pushed the page: an installed iOS 27 app starts scrolled to -62, its top safe area, so the
   *  page already sits below the status bar (apps/pwadebug's README). The Home Screen's own top gives that back. */
  let pushed = $state(0);
  $effect(() => {
    const measure = () => {
      pageHeight = fullHeight();
      pushed = Math.max(0, -(window.visualViewport?.pageTop ?? window.scrollY));
    };
    const later = [setTimeout(measure, 300), setTimeout(measure, 1500)];
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      later.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
      window.removeEventListener('load', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  });
  /** The grid's height when a search began, so the field stays put while the results shrink. */
  let resultsHeight = $state(null);
  function edit(text) {
    // A wide screen holds the grid's height, so the field stays put while the results shrink. A phone lets the page
    // shrink and goes back to its top, so the matches show above the keyboard.
    if (queryOf(text) && !query && !phone.current) resultsHeight = results.offsetHeight;
    search.text = text;
  }

  $effect(() => {
    if (!query) resultsHeight = null;
  });

  // A phone filtering: back to the top of the page, where the matches are. iOS scrolls to the caret as each letter goes
  // in, so this runs after it has; Search, stuck above the keyboard, stays in view.
  let toTop;
  function showMatches() {
    if (!phone.current || !queryOf(search.text)) return;
    cancelAnimationFrame(toTop);
    toTop = requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, 0)));
  }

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

  // The keyboard covers the bottom of the layout viewport: Search, stuck to the bottom of the screen, rides above it.
  function position() {
    const viewport = window.visualViewport;
    if (!entry.matches(':focus-within') || !keyboardShowing(viewport)) {
      keyboard = null;
      return;
    }
    keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
  }

  $effect(() => {
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('resize', showMatches);
    viewport?.addEventListener('scroll', position);
    window.addEventListener('scroll', position);
    return () => {
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('resize', showMatches);
      viewport?.removeEventListener('scroll', position);
      window.removeEventListener('scroll', position);
    };
  });
</script>

<!-- Escape clears a search from the field or a result. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<main class="home" class:ready class:hidden={covered} inert={covered} data-testid="home-screen" onkeydown={escape}
  style:--keyboard={keyboard === null ? null : `${keyboard}px`} style:--page-height="{pageHeight}px" style:--pushed="{pushed}px">
  <div class="home-results" data-testid="home-results" bind:this={results}
    style:min-height={query && resultsHeight !== null ? `${resultsHeight}px` : null}>
    <p class="home-empty" role="status">{#if registry.loaded && !registry.apps.length}No apps yet. An app appears here when it binds this desktop's
      <code>registry</code> namespace and writes its entry. See the Apps README.{:else if registry.loaded && !shown.length}No apps match “{search.text.trim()}”.{/if}</p>
    <AppGrid {shown} {query} {keepSearch} {launch} />
  </div>
  <div class="search-entry" role="search" aria-label="Apps" bind:this={entry} onfocusin={position}
    onfocusout={() => queueMicrotask(position)}>
    <!-- The launcher's own search field, which filters the grid; Clear is a real button, in the Tab order with a 44-pixel
         target. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="search-field" onkeydowncapture={enter}>
      <span class="search-icon"><Glyph name="search" size={17} /></span>
      <input type="search" class="home-search" data-testid="home-search" placeholder="Search apps" aria-label="Search apps"
        autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"
        value={search.text} oninput={(event) => { edit(event.currentTarget.value); showMatches(); }} />
    </div>
    {#if search.text}
      <button type="button" class="search-clear" data-testid="search-clear" aria-label="Clear search" tabindex="0"
        onclick={() => { clearSearch(); focusSearch(); }}>
        <Glyph name="xmark_circle_fill" size={17} />
      </button>
    {/if}
  </div>
</main>

<style>
  /* The Home Screen is the page: it scrolls as a page does, under the status bar and iOS's own fade at the top, with no
     scroller or clip of its own. It starts below the fade (--fade-top) and Search sticks to the bottom of the screen. It
     is as tall as the window with no keyboard (an installed app keeps the page that tall when the keyboard shrinks the
     window, and reports 100% short of it), so Search can stick anywhere down to the keyboard. */
  .home {
    position: relative; z-index: 1; box-sizing: border-box; min-height: var(--page-height, 100%);
    display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 20px;
    padding: calc(var(--fade-top) + 24px - var(--pushed, 0px)) max(24px, var(--safe-right)) calc(var(--safe-bottom) + 24px) max(24px, var(--safe-left));
    transition: opacity 0.2s, transform 0.2s;
  }
  .home.hidden { opacity: 0; transform: scale(1.04); pointer-events: none; }
  .home-results { width: min(732px, 100%); display: flex; flex-direction: column; align-items: center; }
  .home-empty:not(:empty) { margin-block-start: auto; }

  .home-empty {
    margin: 0; color: #fff; text-align: center; max-width: 420px;
    text-shadow: 0 1px 3px rgb(0 0 0 / 0.35); overflow-wrap: anywhere;
  }
  .home-empty code {
    background: rgb(0 0 0 / 0.25); padding: 1px 5px; border-radius: 5px; font: 13px/18px ui-monospace, SFMono-Regular, monospace;
  }

  /* Search: the NC kit's search field (nc-search-text-field), 36 tall with 10-point corners, the magnifying glass 6 in
     and the text 31 in, on the kit's flat material so it reads on any wallpaper. */
  .home:not(.ready) .search-entry { visibility: hidden; }
  .search-entry {
    /* 12 above the home indicator's safe area, or above the keyboard, which covers it */
    position: sticky; bottom: calc(var(--keyboard, var(--safe-bottom)) + 12px); z-index: 2;
    flex: none; width: min(360px, 100%);
  }
  .search-field { position: relative; z-index: 0; }
  .search-icon {
    position: absolute; left: 8px; top: 50%; translate: 0 -50%; z-index: 1; display: flex; color: var(--secondary-ink);
    pointer-events: none;
  }
  .home-search {
    appearance: none; -webkit-appearance: none; box-sizing: border-box; display: block; width: 100%; height: 36px;
    margin: 0; padding: 0 36px 0 31px; border: 0; border-radius: 10px; outline: none;
    background: var(--material); -webkit-backdrop-filter: var(--material-filter); backdrop-filter: var(--material-filter);
    color: var(--ink); font: 17px/22px var(--font); caret-color: var(--tint);
    /* the caret shows where focus is, as the kit's field: no ring */
  }
  .home-search::placeholder { color: var(--secondary-ink); opacity: 1; }
  .home-search::-webkit-search-cancel-button, .home-search::-webkit-search-decoration { -webkit-appearance: none; }
  /* Clear: the kit's xmark.circle.fill, with a 44-point place to press */
  .search-clear {
    all: unset; position: absolute; right: 0; top: 50%; translate: 0 -50%; width: 36px; height: 36px; cursor: pointer;
    display: grid; place-items: center; color: var(--secondary-ink); z-index: 2;
  }
  .search-clear::before { content: ''; position: absolute; inset: -4px; }
  .search-clear:focus-visible { outline: 2px solid var(--tint); outline-offset: -4px; border-radius: 10px; }
  @media (prefers-reduced-motion: reduce) {
    .home { transition: none; }
  }

  /* A phone, upright or on its side: the rows from the top, 18 apart, and Search at the bottom of the screen. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home { justify-content: flex-start; padding-bottom: 0; }
    .search-entry { margin-block-start: auto; width: 100%; }
    .home-empty:not(:empty) { margin-block: auto; }
  }
</style>
