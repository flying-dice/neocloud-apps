<script module lang="ts">
  import { NCImage, NCImageSymbolConfiguration } from '@neocloud/kit';

  export type TileWeight = 'semibold' | 'bold';
  const cache = new Map<string, string>();

  /**
   * The prototype's tile (Shared.swift's StateTile and PlaceTile) as a data URL: a rounded square of `color` (corners
   * 22.5 % of its side) with the symbol in white at 45 % of the side in points, drawn at its own size and centred, as
   * SwiftUI draws `Image(systemName:).font(.system(size: size * 0.45, weight:))` in a frame. The kit's iconTile fits
   * every symbol to 70 % of the tile, which draws these about 1.5 times as large.
   */
  export function tile(symbol: string, color: string, size: number, weight: TileWeight): string {
    const key = `${symbol}|${color}|${size}|${weight}`;
    const cached = cache.get(key);
    if (cached) return cached;
    const glyph = NCImage.renderSymbol(symbol, NCImageSymbolConfiguration.withPointSize(size * 0.45, weight), 3);
    let inner = '';
    if (glyph) {
      const viewBox = glyph.svg.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${glyph.width} ${glyph.height}`;
      const content = glyph.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/currentColor/g, '#fff');
      inner = `<svg x="${(size - glyph.width) / 2}" y="${(size - glyph.height) / 2}" width="${glyph.width}" height="${glyph.height}" viewBox="${viewBox}" fill="#fff" overflow="visible">${content}</svg>`;
    }
    const url = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`
      + `<rect width="${size}" height="${size}" rx="${size * 0.225}" fill="${color}"/>${inner}</svg>`);
    cache.set(key, url);
    return url;
  }
</script>

<script lang="ts">
  /**
   * A container's state, or a resource, as Settings draws an icon: its symbol in white on a rounded square of a fixed
   * colour (STATE_TINT, TILE). While Docker works on a container, a spinner takes the symbol's place (story 005).
   * `label`: what VoiceOver reads ("Running", "Changing"); none for a resource's, which its row names. `weight`: a
   * state's symbol is bold, a resource's semibold, as the prototype's.
   */
  interface Props { symbol: string; color: string; size?: number; busy?: boolean; label?: string; weight?: TileWeight }
  let { symbol, color, size = 30, busy = false, label, weight = 'semibold' }: Props = $props();
</script>

{#if busy}
  <span class="tile busy" style:width="{size}px" style:height="{size}px" style:background={color} style:border-radius="{size * 0.225}px"
    role="img" aria-label={label ?? 'Changing'}>
    <nc-activity-indicator-view animating color="white" style:transform={size < 40 ? 'scale(0.7)' : undefined} aria-hidden="true"></nc-activity-indicator-view>
  </span>
{:else}
  <img class="tile" src={tile(symbol, color, size, weight)} width={size} height={size} alt={label ?? ''} aria-hidden={label ? undefined : 'true'} />
{/if}

<style>
  .tile { display: block; flex: none; }
  .busy { display: grid; place-items: center; }
</style>
