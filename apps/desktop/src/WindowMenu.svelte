<script>
  import { untrack } from 'svelte';
  import Popover from './components/molecules/Popover.svelte';
  import WindowActions from './components/organisms/WindowActions.svelte';
  import { close, forgetMenu, reload, setMode, windowOf } from './desktop.svelte.js';
  import { appOf } from './registry.svelte.js';
  import { returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';

  /** A window's ••• menu in the launcher's Popover: the layouts as a segmented row of icons, then Reload and Close.
   *  On a phone, where every app is full screen, Home Screen takes the layouts' place. */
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

  function opening() {
    items()[0]?.focus({ preventScroll: true });
  }

  function closing() {
    menu.dismissed = true;
    const win = windowOf(id);
    if (target.isConnected && win && !win.minimized) target.focus({ preventScroll: true });
  }

  function onkeydown(event) {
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
      popover?.close();
    }
  }

  function choose(action) {
    popover?.close();
    if (action === 'home') returnHome(true);
    else if (action === 'close') close(id);
    else if (action === 'reload') reload(id);
    else if (action !== current) setMode(id, action);
  }
</script>

<!-- The arrow keys move between the choices, Enter or Space chooses and Escape closes; the menu inside carries the role. -->
<!-- Dismissing the menu from elsewhere (turning a phone) closes it as a press outside does. -->
<Popover bind:this={popover} class="window-popover {menu.dismissed ? 'leaving' : ''}" {target} open={!menu.dismissed}
  {onkeydown} onopen={opening} onclose={closing} onclosed={() => forgetMenu(menu.key)}>
  <WindowActions {isPhone} {current} {title} dismissed={menu.dismissed} {choose} bind:content />
</Popover>

<style>
  /* App content in a separate iframe can show through the iOS blur without being blurred. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    :global(.window-popover) { --popover-surface: light-dark(rgb(245 245 245 / 0.97), rgb(44 44 46 / 0.97)); }
  }
  :global(.window-popover.leaving) { pointer-events: none; }
</style>
