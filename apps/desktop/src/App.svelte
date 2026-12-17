<script>
  import { onMount, untrack } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { f7, f7ready } from 'framework7-svelte/shared/f7.js';
  import { loadApps } from './registry.svelte.js';
  import { desktop, front, restore, syncSurface } from './desktop.svelte.js';
  import { openSearch, returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';
  import { pinScroll } from './pin.js';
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
    const pinned = [document.documentElement, document.body, document.getElementById('app')];
    for (const el of pinned) el.addEventListener('scroll', pinScroll);
    const appearance = matchMedia('(prefers-color-scheme: dark)');
    const repaint = () => setTimeout(syncSurface, 50);
    appearance.addEventListener('change', repaint);
    let timer;
    (async () => {
      await refresh();
      // Show Search with the icons once Framework7 has set up its Searchbar: before the registry answers it would sit
      // alone mid-screen.
      await new Promise((resolve) => f7ready(resolve));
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
      f7?.popover.close('.window-popover.modal-in');
    });
  });

  function shortcut(event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  }
</script>

<svelte:document onkeydown={shortcut} />

<!-- Framework7's iOS theme, following the device's appearance. The window menus are its direct children, where
     Framework7 opens its popovers. -->
<F7App theme="ios" darkMode="auto">
  <div id="app">
    <HomeScreen {ready} />
    <Stage />
    <!-- Back to the Home Screen with every window still loaded. A phone has Home in each window's menu instead. The
         explicit tabindex keeps it, the window menus and Clear in Safari's Tab order, which skips plain buttons. -->
    <button type="button" class="home-bar" class:hidden={!covered} aria-label="Home Screen" data-testid="home-bar" tabindex="0"
      onclick={(event) => returnHome(event.detail === 0)}></button>
  </div>
  <!-- Framework7 reuses the root's popover backdrop: the launcher's own does not dim the windows behind a menu. -->
  <div class="popover-backdrop menu-backdrop"></div>
  {#each desktop.menus as menu (menu.key)}
    <WindowMenu {menu} />
  {/each}
  {#if notice}<div class="notice" role="status">{notice}</div>{/if}
</F7App>

<style>
  /* clip, not hidden: a window reaching past the edge must never scroll the desktop to show its iframe */
  #app { position: fixed; inset: 0; overflow: clip; background: var(--wallpaper); }
  /* 14 px tall, centred in the 36 px bottom band; the ::before is a taller, invisible place to press */
  .home-bar {
    position: absolute; inset: auto var(--safe-right) calc(var(--safe-bottom) + 11px) var(--safe-left);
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
  .popover-backdrop.menu-backdrop { background: transparent; }
  /* Give WebKit a solid fixed surface to extend into the status bar. */
  :global(:root.app-front) #app { background: var(--status-surface); }
  @media (display-mode: standalone) {
    #app { min-height: var(--installed-height); background: light-dark(#f2f2f7, #000); }
    :global(:root:not(.app-front)) #app::before {
      content: ""; position: absolute; inset: 0; background: var(--wallpaper); pointer-events: none;
    }
  }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home-bar { display: none; }
  }
</style>
