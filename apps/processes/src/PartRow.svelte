<script lang="ts">
  /**
   * A part of the machine on This Machine: Settings' white-on-colour tile, its name with its figure in grey at the
   * trailing edge, a second line for a figure too long to trail, and a bar for how full it is beneath (story 011). Put
   * it in an `nc-row`. The shell's rows have no bar, so this is the app's own, from kit atoms.
   */
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import { PARTS, type Summary } from './model.ts';
  import type { Part } from './types.ts';

  let { part, summary, chevron = false }: { part: Part; summary: Summary; chevron?: boolean } = $props();
  const info = $derived(PARTS[part]);
</script>

<span class="part" class:tall={summary.fraction != null || !!summary.detail}>
  <img class="tile" src={iconTile(info.symbol, info.color)} alt="" width="29" height="29" />
  <span class="line"><span class="title">{info.title}</span>{#if summary.value}<span class="value">{summary.value}</span>{/if}</span>
  {#if summary.detail}<span class="detail">{summary.detail}</span>{/if}
  {#if summary.fraction != null}
    <nc-progress-view class="bar" progress={summary.fraction} progress-tint-color={info.color} aria-label={info.title}></nc-progress-view>
  {/if}
  {#if chevron}<nc-image-view class="chevron" image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}
</span>

<style>
  /* 44 pt rows; with a bar or a second line, 14 pt above the name and 15.33 below the bar (60.33 pt, the prototype's). */
  .part { display: grid; grid-template-columns: 29px minmax(0, 1fr) auto; column-gap: 12px; row-gap: 5px; align-items: center;
    width: 100%; min-height: 44px; box-sizing: border-box; padding: 7.5px 0; font-variant-numeric: tabular-nums; }
  .tall { padding: 14px 0 15.33px; }
  /* No chevron (iPad, where choosing a part shows it beside): no column for one. */
  .part:not(:has(.chevron)) { grid-template-columns: 29px minmax(0, 1fr); }
  .tile { grid-row: 1 / span 2; grid-column: 1; border-radius: 7px; }
  .part:not(.tall) .tile { grid-row: 1; }
  .line { grid-column: 2; display: flex; gap: 8px; align-items: baseline; min-width: 0; }
  .title { flex: 1; font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .value { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-secondary-label); white-space: nowrap; }
  .detail { grid-column: 2; font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
  .bar { grid-column: 2; }
  .chevron { grid-column: 3; grid-row: 1 / span 2; width: 8px; height: 13px; margin-inline-start: 2px; }
  .part:not(.tall) .chevron { grid-row: 1; }
</style>
