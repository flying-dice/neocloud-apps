<script>
  /** The card's key, which Framework7 Icons does not draw: horizontal in the item tiles, upright beside All Items. In
   *  a tile it sits on the accent's wash at the card's size and corners. */
  let { tile = 0, radius = 0, size = 20, upright = false, outline = false } = $props();
</script>

{#snippet key()}
  <svg class="kc-key" class:upright class:outline viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <path fill-rule="evenodd" d="M16 6.5a5.5 5.5 0 1 1-5.2 7.3H9.6l-1.1 1.4-1.2-1.4-1.2 1.4-1.2-1.4-1.3 1.4L2 13.8v-3.6h8.8A5.5 5.5 0 0 1 16 6.5Zm1.6 3.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z" />
  </svg>
{/snippet}

{#if tile}
  <span class="kc-tile" style:--kc-tile-size="{tile}px" style:--kc-tile-radius="{radius}px">{@render key()}</span>
{:else}
  {@render key()}
{/if}

<style>
  .kc-tile {
    display: inline-flex; align-items: center; justify-content: center; flex: none;
    width: var(--kc-tile-size); height: var(--kc-tile-size); border-radius: var(--kc-tile-radius);
    background: var(--kc-tile-wash); color: var(--f7-theme-color);
  }
  .kc-key { display: block; fill: currentColor; }
  .kc-key.upright { transform: rotate(-90deg); }
  .kc-key.outline { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; }
</style>
