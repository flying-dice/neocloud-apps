<script lang="ts" module>
  /**
   * A part of the machine on This Machine: its name with its figure in grey at the trailing edge, a second line for a
   * figure too long to trail, and a bar for how full it is beneath (story 011). Put it in an `nc-row` with
   * `partTile(part)` attached: Settings' white-on-colour tile is the row's leading accessory, so the row's content (and
   * its separator) starts at the name, as a row with a symbol does. The shell's rows have no bar, so this is the app's
   * own, from kit atoms.
   */
  import { NCCellAccessory } from '@neocloud/kit';
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import { PARTS, type Summary } from './model.ts';
  import type { Part } from './types.ts';

  /**
   * The part's 29 pt tile as the row's leading accessory, 12 pt before the name (the prototype's HStack spacing),
   * centred in the row as the prototype's is.
   */
  export function partTile(part: Part) {
    return (row: HTMLElement & { accessories?: unknown[] }) => {
      const tile = Object.assign(document.createElement('img'), { src: iconTile(PARTS[part].symbol, PARTS[part].color), alt: '', width: 29, height: 29 });
      Object.assign(tile.style, { display: 'block', borderRadius: '7px' });
      row.accessories = [NCCellAccessory.customView(tile, { placement: 'leading' })];
    };
  }
</script>

<script lang="ts">
  let { part, summary, chevron = false }: { part: Part; summary: Summary; chevron?: boolean } = $props();
  const info = $derived(PARTS[part]);
</script>

<span class="part" class:tall={summary.fraction != null || !!summary.detail}>
  <span class="line"><span class="title">{info.title}</span>{#if summary.value}<span class="value">{summary.value}</span>{/if}</span>
  {#if summary.detail}<span class="detail">{summary.detail}</span>{/if}
  {#if summary.fraction != null}
    <nc-progress-view class="bar" progress={summary.fraction} progress-tint-color={info.color} aria-label={info.title}></nc-progress-view>
  {/if}
  {#if chevron}<nc-image-view class="chevron" image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}
</span>

<style>
  /* 44 pt rows; with a bar or a second line, 14 pt above the name and 15.33 below the bar (60.33 pt, the prototype's). */
  .part { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; row-gap: 5px; align-items: center;
    width: 100%; min-height: 44px; box-sizing: border-box; padding: 7.5px 0; font-variant-numeric: tabular-nums; }
  .tall { padding: 14px 0 15.33px; }
  /* No chevron (iPad, where choosing a part shows it beside): no column for one. */
  .part:not(:has(.chevron)) { grid-template-columns: minmax(0, 1fr); }
  .line { grid-column: 1; display: flex; gap: 8px; align-items: baseline; min-width: 0; }
  .title { flex: 1; font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .value { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-secondary-label); white-space: nowrap; }
  .detail { grid-column: 1; font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
  .bar { grid-column: 1; }
  .chevron { grid-column: 2; grid-row: 1 / span 2; width: 8px; height: 13px; margin-inline-start: 2px; }
  .part:not(.tall) .chevron { grid-row: 1; }
</style>
