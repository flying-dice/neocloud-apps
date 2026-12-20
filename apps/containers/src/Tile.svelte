<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';

  /**
   * A container's state, or a resource, as Settings draws an icon: its symbol in white on a rounded square of a fixed
   * colour (STATE_TINT, TILE). While Docker works on a container, a spinner takes the symbol's place (story 005).
   * `label`: what VoiceOver reads ("Running", "Changing"); none for a resource's, which its row names.
   */
  interface Props { symbol: string; color: string; size?: number; busy?: boolean; label?: string }
  let { symbol, color, size = 30, busy = false, label }: Props = $props();
</script>

{#if busy}
  <span class="tile busy" style:width="{size}px" style:height="{size}px" style:background={color} style:border-radius="{size * 0.225}px"
    role="img" aria-label={label ?? 'Changing'}>
    <nc-activity-indicator-view animating color="white" style:transform={size < 40 ? 'scale(0.7)' : undefined} aria-hidden="true"></nc-activity-indicator-view>
  </span>
{:else}
  <img class="tile" src={iconTile(symbol, color, size)} width={size} height={size} alt={label ?? ''} aria-hidden={label ? undefined : 'true'} />
{/if}

<style>
  .tile { display: block; flex: none; }
  .busy { display: grid; place-items: center; }
</style>
