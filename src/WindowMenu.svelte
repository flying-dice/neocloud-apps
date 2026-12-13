<script>
  import { onMount, untrack } from 'svelte';
  import { close, forgetMenu, reload, setMode, windowOf } from './desktop.svelte.js';
  import { appOf } from './registry.svelte.js';
  import { returnHome } from './home.svelte.js';
  import { phone } from './viewport.svelte.js';

  /** A window's ••• menu in the Kit's popover: the layouts as a row of icons, then Reload and Close. On a phone, where
   *  every app is full screen, Home Screen takes the layouts' place. */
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
  const contentHeight = isPhone ? 132 : 144;

  let popover;
  let content;
  const items = () => [...content.querySelectorAll('[data-action]')];

  onMount(() => {
    popover.source = target;
    popover.preferredContentWidth = Math.min(250, document.documentElement.clientWidth - 32);
    popover.preferredContentHeight = contentHeight;
    if (target.getBoundingClientRect().bottom + contentHeight + 20 > window.innerHeight) {
      popover.permittedArrowDirections = 'down';
    }
    popover.present();
    popover.updateComplete.then(() => {
      if (popover.isPresented) items()[0]?.focus({ preventScroll: true });
    });
  });

  function dismissed() {
    menu.dismissed = true;
    const win = windowOf(id);
    if (target.isConnected && win && !win.minimized) target.focus({ preventScroll: true });
    setTimeout(() => forgetMenu(menu.key), 300);
  }

  function keydown(event) {
    const list = items();
    const at = list.indexOf(document.activeElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step && at >= 0) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      popover.dismiss();
    }
  }

  function choose(action) {
    popover.dismiss();
    if (action === 'home') returnHome(true);
    else if (action === 'close') close(id);
    else if (action === 'reload') reload(id);
    else if (action !== current) setMode(id, action);
  }
</script>

{#snippet action(name, label, icon, destructive = false)}
  <button type="button" role="menuitem" class="action" class:destructive data-action={name} onclick={() => choose(name)}>
    <span>{label}</span><ui-image-view image={icon} point-size="17" rendering-mode="alwaysOriginal" aria-hidden="true"></ui-image-view>
  </button>
{/snippet}

<!-- The arrow keys move between the choices and Escape closes; the menu inside carries the role. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<ui-popover bind:this={popover} class:leaving={menu.dismissed} ondidDismiss={dismissed} onkeydown={keydown}>
  <div class="desk-menu" role="menu" aria-label="{title} multitasking" bind:this={content} inert={menu.dismissed}
    aria-hidden={menu.dismissed ? 'true' : undefined}>
    {#if isPhone}
      {@render action('home', 'Home Screen', 'square_grid_2x2')}
    {:else}
      <div class="layouts" role="group" aria-label="Layout">
        {#each LAYOUTS as layout (layout.mode)}
          <button type="button" role="menuitemradio" class="layout" aria-checked={current === layout.mode ? 'true' : 'false'}
            data-action={layout.mode} data-testid="window-layout-{layout.mode}" aria-label={layout.label} title={layout.label}
            onclick={() => choose(layout.mode)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
              {#each layout.panes as pane, i (i)}
                <rect class="pane" class:dim={pane.dim} x={pane.x} y={pane.y} width={pane.w} height={pane.h} rx="1" />
              {/each}
            </svg>
          </button>
        {/each}
      </div>
    {/if}
    {@render action('reload', 'Reload', 'arrow_clockwise')}
    {@render action('close', 'Close', 'xmark', true)}
  </div>
</ui-popover>

<style>
  ui-popover { z-index: 5600; }
  ui-popover.leaving { pointer-events: none; }
  .desk-menu { color: var(--fleet-label); }
  /* Layout choices occupy one row above the window actions. */
  .layouts { display: flex; justify-content: space-between; padding: 8px; }
  .layout {
    all: unset; box-sizing: border-box; width: 52px; height: 40px; display: grid; place-items: center;
    border-radius: 9px; color: var(--fleet-label-secondary); cursor: pointer;
  }
  .layout:hover { background: var(--fleet-fill); color: var(--fleet-label); }
  .layout[aria-checked="true"] { color: var(--ui-tint, var(--fleet-tint)); }
  .layout svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; }
  .pane { fill: currentColor; stroke: none; }
  .pane.dim { opacity: 0.35; }
  .action {
    all: unset; box-sizing: border-box; width: 100%; height: 44px; padding: 0 16px; display: flex; align-items: center;
    justify-content: space-between; cursor: pointer; color: var(--fleet-label); font: var(--fleet-font-body);
    box-shadow: 0 -0.5px 0 var(--fleet-separator);
  }
  .action:hover { background: var(--fleet-fill); }
  .action.destructive { color: var(--ui-action-danger); }
  .layout:focus-visible, .action:focus-visible { outline: 3px solid var(--ui-focus-ring); outline-offset: -3px; }
</style>
