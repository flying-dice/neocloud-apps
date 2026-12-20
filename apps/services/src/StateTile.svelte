<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import { TILES } from './model.ts';
  import type { StateName } from './types.ts';

  /**
   * A state as a Settings icon: its symbol in white on a rounded square of its colour, or, while the operating system
   * works on the service, a spinner in its place. Hidden from assistive technology: the state's word beside it is read.
   */
  let { state, busy = false }: { state: StateName; busy?: boolean } = $props();
</script>

{#if busy}
  <span class="tile"><nc-activity-indicator-view animating aria-hidden="true"></nc-activity-indicator-view></span>
{:else}
  <img class="tile" src={iconTile(TILES[state].symbol, TILES[state].color, 30)} alt="" width="30" height="30" aria-hidden="true" />
{/if}

<style>
  .tile { display: grid; place-items: center; width: 30px; height: 30px; }
</style>
