<script>
  import { onMount } from 'svelte';

  /** The launcher's own popover: the NC kit's menu platter, 250 wide, hung 6 under the control that opened it (over it
   *  when there is no room below), kept 8 inside the screen, with an invisible backdrop that closes it on a press outside. It opens
   *  without animation, as the window menus always did. */
  let { target, open = true, class: className = '', onopen, onclose, onclosed, onkeydown, children } = $props();

  const WIDTH = 250, MARGIN = 8, GAP = 6;
  let panel;
  let place = $state(null);
  let closed = false;

  function position() {
    const anchor = target.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const height = panel.offsetHeight;
    const left = Math.min(Math.max(anchor.left + anchor.width / 2 - WIDTH / 2, MARGIN), vw - WIDTH - MARGIN);
    const below = anchor.bottom + GAP + height + MARGIN <= vh;
    const top = below ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - height - GAP);
    place = { left, top, below };
  }

  /** Close: the opener's handler runs first (it hands focus back), then the closed one removes the menu. */
  export function close() {
    if (closed) return;
    closed = true;
    onclose?.();
    onclosed?.();
  }

  onMount(() => {
    position();
    onopen?.();
    const reflow = () => position();
    window.addEventListener('resize', reflow);
    return () => window.removeEventListener('resize', reflow);
  });

  $effect(() => { if (!open) close(); });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="popover-backdrop" onpointerdown={close}></div>
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="popover {className}" class:placed={place} class:above={place && !place.below} bind:this={panel} {onkeydown}
  style:left="{place?.left ?? 0}px" style:top="{place?.top ?? 0}px" style:width="{WIDTH}px">
  {@render children()}
</div>

<style>
  .popover-backdrop { position: fixed; inset: 0; z-index: 13499; }
  /* The NC kit's pull-down platter (nc-menu): 13-point corners, its flat material and a large, soft shadow. No glass. */
  .popover {
    position: fixed; z-index: 13500; visibility: hidden; border-radius: 13px; overflow: hidden; color: var(--ink);
    background: var(--popover-surface, var(--material));
    -webkit-backdrop-filter: var(--material-filter); backdrop-filter: var(--material-filter);
    box-shadow: 0 0 72.3px 33.84px rgb(0 0 0 / 0.098);
  }
  .popover.placed { visibility: visible; }
</style>
