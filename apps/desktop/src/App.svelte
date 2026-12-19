<script>
  import { onMount, untrack } from 'svelte';
  import { loadApps } from './registry.svelte.js';
  import { desktop, front, restore, syncSurface } from './desktop.svelte.js';
  import { openSearch, returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';
  import { pinAt, pinScroll } from './pin.js';
  import HomeScreen from './HomeScreen.svelte';
  import Stage from './Stage.svelte';
  import WindowMenu from './WindowMenu.svelte';

  let ready = $state(false);
  let notice = $state('');
  const covered = $derived(Boolean(front()));

  function notify(text) {
    notice = text;
    setTimeout(() => { if (notice === text) notice = ''; }, 4000);
  }

  async function refresh() {
    try { await loadApps(); } catch (error) { notify(`Couldn't load the apps: ${error.message}`); }
  }

  onMount(() => {
    // The page scrolls the Home Screen; while an app is in front nothing may scroll it behind the windows.
    const pinned = [document.documentElement, document.body, window];
    for (const el of pinned) el.addEventListener('scroll', pinScroll);
    const appearance = matchMedia('(prefers-color-scheme: dark)');
    const repaint = () => setTimeout(syncSurface, 50);
    appearance.addEventListener('change', repaint);
    let timer;
    (async () => {
      await refresh();
      // Show Search with the icons: before the registry answers it would sit alone mid-screen.
      ready = true;
      restore();
      // new registrations show up without a reload
      timer = setInterval(refresh, 20000);
    })();
    return () => {
      for (const el of pinned) el.removeEventListener('scroll', pinScroll);
      appearance.removeEventListener('change', repaint);
      clearInterval(timer);
    };
  });

  // Turning a phone, or resizing past a breakpoint: the status bar follows, and open menus close (their choices differ).
  $effect(() => {
    phone.current;
    untrack(() => {
      if (!desktop.restored) return;
      syncSurface();
      for (const menu of desktop.menus) menu.dismissed = true;
    });
  });

  // An app in front: the page behind keeps its place.
  $effect(() => {
    const root = document.documentElement;
    if (covered) pinAt(document.scrollingElement.scrollTop);
    root.classList.toggle('covered', covered);
  });

  function shortcut(event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  }
</script>

<svelte:document onkeydown={shortcut} />

<!-- The launcher's own shell: the Home Screen and the windows in #app, the window menus beside it, over everything. -->
<div id="app">
  <HomeScreen {ready} />
  <Stage />
  <!-- Back to the Home Screen with every window still loaded. A phone has Home in each window's menu instead. The
       explicit tabindex keeps it, the window menus and Clear in Safari's Tab order, which skips plain buttons. -->
  <button type="button" class="home-bar" class:hidden={!covered} aria-label="Home Screen" data-testid="home-bar" tabindex="0"
    onclick={(event) => returnHome(event.detail === 0)}></button>
</div>
{#each desktop.menus as menu (menu.key)}
  <WindowMenu {menu} />
{/each}
{#if notice}<div class="notice" role="status">{notice}</div>{/if}

<style>
  /* The page: the Home Screen in its flow, scrolling as a page does; the wallpaper a fixed layer behind it, from the top
     of the screen to the bottom (under the status bar too). The windows and Home bar sit over it, fixed. */
  #app { position: relative; min-height: 100dvh; }
  #app::before { content: ""; position: fixed; inset: 0; z-index: 0; background: var(--wallpaper); pointer-events: none; }
  /* 14 px tall, centred in the 36 px bottom band; the ::before is a taller, invisible place to press */
  .home-bar {
    position: fixed; inset: auto var(--safe-right) calc(var(--safe-bottom) + 11px) var(--safe-left);
    margin-inline: auto; width: 134px; height: 14px; border-radius: 7px;
    background: rgb(255 255 255 / 0.9); border: 0; padding: 0; z-index: 5500;
  }
  .home-bar.hidden { display: none; }
  .home-bar:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
  .home-bar::before { content: ""; position: absolute; inset: -11px -10px; }
  .notice {
    position: fixed; left: 50%; bottom: calc(var(--safe-bottom) + 18px); transform: translateX(-50%);
    padding: 8px 14px; border-radius: 12px; background: rgb(0 0 0 / 0.55); color: #fff;
    font-size: var(--nc-footnote); line-height: var(--nc-footnote-line); z-index: 6000;
  }
  /* A phone's front app fills the screen: the layer behind takes its colour, under the status bar too. */
  :global(:root.app-front) #app::before { background: var(--status-surface); }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home-bar { display: none; }
  }
</style>
