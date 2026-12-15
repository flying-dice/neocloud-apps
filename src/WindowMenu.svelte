<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { close, forgetMenu, reload, setMode, windowOf } from './desktop.svelte.js';
  import { appOf } from './registry.svelte.js';
  import { returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';

  /** A window's ••• menu in a Framework7 Popover: the layouts as a Segmented row of icons, then a List with Reload and
   *  Close. On a phone, where every app is full screen, Home Screen takes the layouts' place. */
  let { menu } = $props();

  // the vOS layout icons (its icon set, `layout.*`): a window outline and the panes the layout fills
  const LAYOUTS = [
    { mode: 'float', label: 'Window', panes: [{ x: 7, y: 8.5, w: 10, h: 7 }] },
    { mode: 'fullscreen', label: 'Full Screen', panes: [{ x: 5, y: 7.5, w: 14, h: 9 }] },
    { mode: 'left', label: 'Split View Left', panes: [{ x: 5, y: 7.5, w: 6, h: 9 }, { x: 13, y: 7.5, w: 6, h: 9, dim: true }] },
    { mode: 'right', label: 'Split View Right', panes: [{ x: 5, y: 7.5, w: 6, h: 9, dim: true }, { x: 13, y: 7.5, w: 6, h: 9 }] },
  ];

  // What the menu offers is decided as it opens.
  const { id, target, isPhone, current, title } = untrack(() => ({
    id: menu.id,
    target: menu.target,
    isPhone: phone.current,
    current: phone.current ? 'fullscreen' : windowOf(menu.id)?.mode,
    title: appOf(menu.id)?.title ?? menu.id,
  }));
  const ACTIONS = [
    ...(isPhone ? [{ action: 'home', label: 'Home Screen', glyph: 'square_grid_2x2' }] : []),
    { action: 'reload', label: 'Reload', glyph: 'arrow_clockwise' },
    { action: 'close', label: 'Close', glyph: 'xmark', destructive: true },
  ];

  let popover;
  let content;
  const items = () => [...content.querySelectorAll('[data-action]')];

  onMount(() => {
    // Framework7's List draws each action as a link in a list item. Make the links the menu's items, focusable by the
    // arrow keys, each marked with its action for the click and key handlers.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    for (const li of content.querySelectorAll('li[data-menu-action]')) {
      const link = li.querySelector('a');
      link.setAttribute('role', 'menuitem');
      link.dataset.action = li.dataset.menuAction;
      link.removeAttribute('href');
      link.tabIndex = -1;
    }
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

  // One listener for both controls: a List item's handler would also run for its link.
  function click(event) {
    const choice = event.target.closest('[data-action]');
    if (choice && !menu.dismissed) choose(choice.dataset.action);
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
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div class="desk-menu" role="menu" aria-label="{title} multitasking" bind:this={content} inert={menu.dismissed}
    onclick={click}
    aria-hidden={menu.dismissed ? 'true' : undefined}>
    {#if !isPhone}
      <Segmented strong class="layouts" role="group" aria-label="Layout">
        {#each LAYOUTS as layout (layout.mode)}
          <Button type="button" role="menuitemradio" class="layout" active={current === layout.mode}
            aria-checked={current === layout.mode ? 'true' : 'false'} data-action={layout.mode} tabindex="-1"
            data-testid="window-layout-{layout.mode}" aria-label={layout.label} title={layout.label}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
              {#each layout.panes as pane, i (i)}
                <rect class="pane" class:dim={pane.dim} x={pane.x} y={pane.y} width={pane.w} height={pane.h} rx="1" />
              {/each}
            </svg>
          </Button>
        {/each}
      </Segmented>
    {/if}
    <List menuList dividers class="actions">
      {#each ACTIONS as item (item.action)}
        <ListItem link title={item.label} data-menu-action={item.action} class={item.destructive ? 'destructive' : ''}>
          {#snippet after()}<Icon f7={item.glyph} size={20} aria-hidden="true" />{/snippet}
        </ListItem>
      {/each}
    </List>
  </div>
</Popover>

<style>
  :global(.window-popover) { --f7-popover-width: 250px; }
  /* App content in a separate iframe can show through the iOS blur without being blurred. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    :global(.window-popover .popover-inner) { --f7-glass-bg-color: rgb(248 248 250 / 0.97); }
    :global(.dark .window-popover .popover-inner) { --f7-glass-bg-color: rgb(38 38 41 / 0.97); }
  }
  :global(.window-popover.leaving) { pointer-events: none; }
  /* Layout choices occupy one row above the window actions. */
  .desk-menu :global(.layouts) { margin: 8px; }
  .desk-menu :global(.layout) { height: 40px; }
  .desk-menu :global(.layout svg) { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; }
  .pane { fill: currentColor; stroke: none; }
  .pane.dim { opacity: 0.35; }
  .desk-menu :global(.actions) {
    margin: 0;
    --f7-menu-list-font-size: var(--f7-font-size);
    --f7-menu-list-item-title-font-size: var(--f7-font-size);
    --f7-menu-list-item-title-font-weight: 400;
    --f7-list-item-title-line-height: var(--f7-line-height);
  }
  .desk-menu :global(.actions .item-link) { cursor: pointer; }
  .desk-menu :global(.destructive .item-title), .desk-menu :global(.destructive .item-after) { color: var(--f7-color-red); }
  .desk-menu :global(.layout:focus-visible), .desk-menu :global([role="menuitem"]:focus-visible) {
    outline: 3px solid var(--f7-theme-color); outline-offset: -3px;
  }
</style>
