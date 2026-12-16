<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import WindowActions from './components/organisms/WindowActions.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { close, forgetMenu, reload, setMode, windowOf } from './desktop.svelte.js';
  import { appOf } from './registry.svelte.js';
  import { returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';

  /** A window's ••• menu in a Framework7 Popover: the layouts as a Segmented row of icons, then a List with Reload and
   *  Close. On a phone, where every app is full screen, Home Screen takes the layouts' place. */
  let { menu } = $props();

  // What the menu offers is decided as it opens.
  const { id, target, isPhone, current, title } = untrack(() => ({
    id: menu.id,
    target: menu.target,
    isPhone: phone.current,
    current: phone.current ? 'fullscreen' : windowOf(menu.id)?.mode,
    title: appOf(menu.id)?.title ?? menu.id,
  }));
  let popover;
  let content = $state();
  const items = () => [...content.querySelectorAll('[data-action]')];

  onMount(() => {
    f7ready(() => popover.instance().open(target));
  });

  function opening() {
    items()[0]?.focus({ preventScroll: true });
  }

  function closing() {
    menu.dismissed = true;
    const win = windowOf(id);
    if (target.isConnected && win && !win.minimized) target.focus({ preventScroll: true });
  }

  function keydown(event) {
    const list = items();
    const at = list.indexOf(document.activeElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step && at >= 0) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    }
    if ((event.key === 'Enter' || event.key === ' ') && at >= 0 && list[at].getAttribute('role') === 'menuitem') {
      event.preventDefault();
      choose(list[at].dataset.action);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      popover.instance()?.close();
    }
  }

  function choose(action) {
    popover.instance()?.close();
    if (action === 'home') returnHome(true);
    else if (action === 'close') close(id);
    else if (action === 'reload') reload(id);
    else if (action !== current) setMode(id, action);
  }
</script>

<!-- The arrow keys move between the choices, Enter or Space chooses and Escape closes; the menu inside carries the role. -->
<!-- A menu can be dismissed or replaced while it opens. Finish both steps synchronously so a late transition
     callback cannot access the destroyed popover after forgetMenu has removed it. -->
<Popover animate={false} bind:this={popover} class="window-popover {menu.dismissed ? 'leaving' : ''}" targetEl={target}
  onkeydown={keydown} onPopoverOpen={opening} onPopoverClose={closing} onPopoverClosed={() => forgetMenu(menu.key)}>
  <WindowActions {isPhone} {current} {title} dismissed={menu.dismissed} {choose} bind:content />
</Popover>

<style>
  :global(.window-popover) { --f7-popover-width: 280px; }
  /* App content in a separate iframe, or the wallpaper beside a window, can show through the iOS blur without being
     blurred: the single inner pane takes a near-opaque tint at every width, and is opaque with Reduce Transparency or
     Increase Contrast. */
  :global(.window-popover .popover-inner) { --f7-glass-bg-color: rgb(248 248 250 / 0.97); }
  :global(.dark .window-popover .popover-inner) { --f7-glass-bg-color: rgb(38 38 41 / 0.97); }
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    :global(.window-popover .popover-inner) { --f7-glass-bg-color: rgb(248 248 250); }
    :global(.dark .window-popover .popover-inner) { --f7-glass-bg-color: rgb(38 38 41); }
  }
  :global(.window-popover.leaving) { pointer-events: none; }
</style>
