<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import { colourVar } from './colour.ts';

  /**
   * A symbol in white on a rounded square of a colour, as the prototype draws a list's or a field's tile. The kit's
   * `iconTile` fills the square with UIKit's light values in both appearances (Settings' icons); the prototype's tiles
   * take the dark ones in dark, as its titles and swatches do. So the square is drawn here in the colour's CSS variable,
   * which follows light and dark, and only the white symbol comes from `iconTile` (on a clear square). README: shared need.
   */
  let { symbol, colour, size = 30 }: { symbol: string; colour: string; size?: number } = $props();
</script>

<!-- One image, its square the image's own background: a Label is a picture just before its text. -->
<img class="tile" src={iconTile(symbol, 'transparent', size)} alt="" width={size} height={size}
  style:background-color={colourVar(colour)} style:border-radius={size * 0.225 + 'px'} />

<style>
  .tile { flex: none; display: block; }
</style>
