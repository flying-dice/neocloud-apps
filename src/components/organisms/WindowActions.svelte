<script>
  import { onMount } from 'svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';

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

  onMount(() => {
    // Framework7's List draws each action as a link in a list item. Make the links the menu's items, focusable by the
    // arrow keys, each marked with its action for the click and key handlers.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    for (const li of content.querySelectorAll('li[data-menu-action]')) {
      const link = li.querySelector('a');
      link.setAttribute('role', 'menuitem');
      // Exclude the generated chevron from the spoken name.
      link.setAttribute('aria-label', li.dataset.menuLabel);
      link.dataset.action = li.dataset.menuAction;
      link.dataset.testid = 'window-action-' + li.dataset.menuAction;
      link.removeAttribute('href');
      link.tabIndex = -1;
    }
  });

  // One listener for both controls: a List item's handler would also run for its link.
  function click(event) {
    const choice = event.target.closest('[data-action]');
    if (choice && !dismissed) choose(choice.dataset.action);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
<div class="desk-menu" class:phone={isPhone} data-testid="window-actions" role="menu" aria-label="{title} multitasking" bind:this={content} inert={dismissed}
  onclick={click}
  aria-hidden={dismissed ? 'true' : undefined}>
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
      <ListItem link title={item.label} data-menu-action={item.action} data-menu-label={item.label} class={item.destructive ? 'destructive' : ''}>
        {#snippet media()}<Icon f7={item.glyph} size={20} aria-hidden="true" />{/snippet}
      </ListItem>
    {/each}
  </List>
</div>

<style>
  /* Layout choices occupy one row above the window actions. */
  .desk-menu :global(.layouts) { margin: 8px; }
  .desk-menu :global(.layout) { height: 44px; min-width: 44px; }
  .desk-menu :global(.layout svg) { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; }
  .pane { fill: currentColor; stroke: none; }
  .pane.dim { opacity: 0.35; }
  /* Flat rows of at least 48 pixels, with no material of their own: the popover's surface is the menu's only one. */
  .desk-menu :global(.actions) {
    margin: 0;
    --f7-menu-list-item-min-height: 48px;
    --f7-list-item-min-height: 48px;
    --f7-menu-list-font-size: var(--f7-font-size);
    --f7-menu-list-item-title-font-size: var(--f7-font-size);
    --f7-menu-list-item-title-font-weight: 400;
    --f7-list-item-title-line-height: var(--f7-line-height);
  }
  .desk-menu :global(.actions .item-link) { cursor: pointer; }
  .desk-menu :global(.item-media) { color: inherit; }
  .desk-menu.phone :global(.actions) {
    --f7-list-item-media-margin: 12px;
  }
  .desk-menu.phone :global(.actions li:not(.list-group-title)) { padding-block: 0; }
  .desk-menu :global(.destructive .item-title), .desk-menu :global(.destructive .item-media) { color: var(--f7-color-red); }
  .desk-menu :global(.layout:focus-visible), .desk-menu :global([role="menuitem"]:focus-visible) {
    outline: 3px solid var(--f7-theme-color); outline-offset: -3px;
  }
</style>
