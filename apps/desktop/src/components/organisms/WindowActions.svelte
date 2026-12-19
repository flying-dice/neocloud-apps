<script>
  import Glyph from '../atoms/Glyph.svelte';

  let { isPhone, current, title, dismissed = false, choose, content = $bindable() } = $props();

  // the vOS layout icons (its icon set, `layout.*`): a window outline and the panes the layout fills
  const LAYOUTS = [
    { mode: 'float', label: 'Window', panes: [{ x: 7, y: 8.5, w: 10, h: 7 }] },
    { mode: 'fullscreen', label: 'Full Screen', panes: [{ x: 5, y: 7.5, w: 14, h: 9 }] },
    { mode: 'left', label: 'Split View Left', panes: [{ x: 5, y: 7.5, w: 6, h: 9 }, { x: 13, y: 7.5, w: 6, h: 9, dim: true }] },
    { mode: 'right', label: 'Split View Right', panes: [{ x: 5, y: 7.5, w: 6, h: 9, dim: true }, { x: 13, y: 7.5, w: 6, h: 9 }] },
  ];

  const ACTIONS = $derived([
    ...(isPhone ? [{ action: 'home', label: 'Home Screen', glyph: 'square_grid_2x2' }] : []),
    { action: 'reload', label: 'Reload', glyph: 'arrow_clockwise' },
    { action: 'close', label: 'Close', glyph: 'xmark', destructive: true },
  ]);

  // One listener for both rows of choices.
  function click(event) {
    const choice = event.target.closest('[data-action]');
    if (choice && !dismissed) choose(choice.dataset.action);
  }
</script>

<!-- The arrow keys move between the choices (WindowMenu); each is out of the Tab order, as in a native menu. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
<div class="desk-menu" class:phone={isPhone} data-testid="window-actions" role="menu" aria-label="{title} multitasking" bind:this={content} inert={dismissed}
  onclick={click}
  aria-hidden={dismissed ? 'true' : undefined}>
  {#if !isPhone}
    <!-- The layouts as the kit's segmented control (nc-segmented-control): a grey track, the current one on a raised thumb,
         hairline dividers between the others; then the kit's group gap. -->
    <div class="layouts" role="group" aria-label="Layout">
      {#each LAYOUTS as layout (layout.mode)}
        <button type="button" role="menuitemradio" class="layout" class:active={current === layout.mode}
          aria-checked={current === layout.mode ? 'true' : 'false'} data-action={layout.mode} tabindex="-1"
          data-testid="window-layout-{layout.mode}" aria-label={layout.label} title={layout.label}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
            {#each layout.panes as pane, i (i)}
              <rect class="pane" class:dim={pane.dim} x={pane.x} y={pane.y} width={pane.w} height={pane.h} rx="1" />
            {/each}
          </svg>
        </button>
      {/each}
    </div>
    <div class="gap" aria-hidden="true"></div>
  {/if}
  <div class="actions">
    {#each ACTIONS as item (item.action)}
      <button type="button" role="menuitem" class="action" class:destructive={item.destructive} data-action={item.action}
        data-testid="window-action-{item.action}" tabindex="-1">
        <span class="action-title">{item.label}</span>
        <Glyph name={item.glyph} size={20} />
      </button>
    {/each}
  </div>
</div>

<style>
  /* The NC kit's look (packages/kit: nc-segmented-control and nc-menu), flat, no glass. */
  .layouts {
    position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); margin: 12px 16px;
    height: 32px; padding: 2px; box-sizing: border-box; border-radius: 9px; background: var(--track-fill); isolation: isolate;
  }
  .layout {
    all: unset; position: relative; display: grid; place-items: center; border-radius: 7px; cursor: pointer; color: var(--ink);
  }
  /* the hairline between two segments, hidden beside the thumb */
  .layout + .layout::before {
    content: ''; position: absolute; left: -0.5px; top: 50%; width: 1px; height: 16px; translate: 0 -50%;
    background: var(--opaque-separator);
  }
  .layout.active + .layout::before, .layout:has(+ .layout.active)::after { opacity: 0; }
  .layout.active + .layout::before { opacity: 0; }
  .layout:has(+ .layout.active) + .layout.active::before { opacity: 0; }
  .layout.active::before { opacity: 0; }
  .layout.active {
    z-index: -1; background: #fff;
    box-shadow: 0 2px 4px rgb(0 0 0 / 0.11), 0 2px 0.5px rgb(0 0 0 / 0.04);
  }
  .layout svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.6; }
  .pane { fill: currentColor; stroke: none; }
  .pane.dim { opacity: 0.35; }
  .layout:active:not(.active) svg { opacity: 0.2; }
  /* the kit's group gap: 8 points that darken the platter */
  .gap { height: 8px; background: var(--menu-gap); }
  /* The actions: the kit's menu rows, 44 tall, the title 16 in and the symbol trailing, a hairline between rows. */
  .actions { display: flex; flex-direction: column; }
  .action {
    all: unset; box-sizing: border-box; position: relative; display: flex; align-items: center; gap: 8px; min-height: 43.67px;
    padding: 0 16px; cursor: default; color: color-mix(in srgb, var(--ink) 96%, transparent); font: 17px/22px var(--font);
  }
  .action + .action::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; transform: scaleY(0.33); transform-origin: 0 0;
    background: var(--menu-separator);
  }
  @media (hover: hover) { .action:hover { background: var(--pressed-fill); } }
  .action:active { background: var(--pressed-fill); }
  .action.destructive { color: var(--destructive); }
  .action-title { flex: 1; min-width: 0; }
  /* the trailing symbol, centred 28 from the platter's edge as the kit's */
  .action :global(.glyph) { width: 24px; margin-inline-end: -2px; }
  .layout:focus-visible, .action:focus-visible { outline: 3px solid var(--tint); outline-offset: -3px; }
  @media (prefers-color-scheme: dark) {
    /* the kit's dark thumb: systemGray2 at 90%, with no shadow */
    .layout.active { background: rgb(99 99 102 / 0.9); box-shadow: none; }
  }
</style>
