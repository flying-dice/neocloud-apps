<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';

  // A row's content as the prototype draws it (an HStack in a SwiftUI List row): a Settings tile (29 pt) or none, the
  // title in body type, an optional second line in subheadline grey, and an optional value at the trailing edge. The
  // shell's nc-row draws a tile row 51 pt tall and a subtitle in caption type, where the prototype's are 44 pt with the
  // subtitle in subheadline (README: a shared need), so these rows slot their own content, as the kit's cell allows.
  // `inset`: the space above the first line, as the prototype's row padding gives it.
  let { symbol, tile = 'systemGray', title, subtitle, value, inset, id }:
    { symbol?: string; tile?: string; title: string; subtitle?: string | null; value?: string | null; inset?: number; id?: string } = $props();
</script>

<span class="label" class:two={!!subtitle} style:padding-block={inset != null ? `${inset}px ${inset - 1}px` : undefined}>
  {#if symbol}<img class="tile" src={iconTile(symbol, tile)} alt="" width="29" height="29" />{/if}
  <span class="texts">
    <span class="title" {id}>{title}</span>
    {#if subtitle}<span class="subtitle">{subtitle}</span>{/if}
  </span>
  {#if value != null}<span class="value">{value}</span>{/if}
</span>

<style>
  .label { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; box-sizing: border-box; padding-block: 7.5px; }
  .texts { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; padding-inline-end: 8px; }
  .title { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); }
  .subtitle { font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
  .label:not(.two) .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tile { flex: none; display: block; }
  .value { flex: none; max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--nc-font-body); line-height: 22px;
    color: var(--nc-color-secondary-label); }
</style>
