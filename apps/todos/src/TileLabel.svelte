<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';

  /**
   * A row's content as the prototype's rows draw it: a symbol on a 30 pt tile of its colour, the name, and a value in
   * grey at the end, 44 pt tall. The shell's `nc-row symbol tile` draws Settings' 29 pt tile with 11 pt above and below
   * it (51 pt rows), where the prototype's SwiftUI rows are 44 pt (README: shared need). `gap` is 12 pt in a List (the
   * overview's places) and 15 pt in a Form's Label (Details, New Todo).
   */
  let { symbol, colour, text, value, gap = 12 }: { symbol: string; colour: string; text: string; value?: string | null; gap?: number } = $props();
</script>

<span class="label" data-separator={`tile-${gap}`} style:column-gap={gap + 'px'}>
  <img src={iconTile(symbol, colour, 30)} alt="" width="30" height="30" />
  <span class="text">{text}</span>
  {#if value != null}<span class="value">{value}</span>{/if}
</span>

<style>
  .label { display: flex; align-items: center; width: 100%; min-width: 0; min-height: 44px; }
  img { flex: none; display: block; }
  .text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .value { flex: none; margin-inline-start: 8px; font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-secondary-label); }
</style>
