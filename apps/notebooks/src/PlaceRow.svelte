<script lang="ts">
  /**
   * A place's row, as the prototype draws it (iOS 18 Notes' Folders, Files' Browse): its symbol in the tint, its name, a
   * count in grey, and at the trailing edge a chevron (a place to go to, on a phone), a checkmark (the open notebook:
   * a choice, not a place, decisions/002) or nothing. `check` keeps the checkmark's room on the notebooks that aren't
   * open, so their counts line up. Put it in an `nc-row`. `held` greys it, as a disabled row (decisions/006).
   */
  interface Props { symbol: string; title: string; count?: number | null; trailing?: 'chevron' | 'check' | 'none'; checked?: boolean; held?: boolean }
  let { symbol, title, count = null, trailing = 'none', checked = false, held = false }: Props = $props();
</script>

<span class="place" class:held class:check={trailing === 'check'} class:chevron={trailing === 'chevron'}>
  <nc-image-view class="symbol" image={symbol} tint-color="tintColor" aria-hidden="true"></nc-image-view>
  <span class="name">{title}</span>
  {#if count != null}<span class="count">{count}</span>{/if}
  {#if trailing === 'chevron'}
    <nc-image-view class="accessory" image="chevron.forward" tint-color="tertiaryLabel" symbol-weight="semibold" aria-hidden="true"></nc-image-view>
  {:else if trailing === 'check'}
    <nc-image-view class="accessory" class:checked image="checkmark" tint-color="tintColor" symbol-weight="semibold" aria-hidden="true"></nc-image-view>
  {/if}
</span>

<style>
  /* The prototype's HStack: the label (a 24 pt symbol column, then the name), a count 8 pt or more after it, then the
     accessory: the chevron 11 pt after the count, the checkmark 10 pt after. */
  .place { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto auto; align-items: center; column-gap: 0; width: 100%; min-height: 44px;
    font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .symbol { width: 24px; height: 22px; grid-column: 1; }
  .name { grid-column: 2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-inline-start: 16px; }
  .count { grid-column: 3; margin-inline-start: 8px; color: var(--nc-color-secondary-label); }
  .accessory { grid-column: 4; }
  .chevron .accessory { width: 7px; height: 12px; margin-inline-start: 11px; }
  .chevron .count { margin-inline-end: 0; }
  .check .accessory { width: 15px; height: 15px; margin-inline-start: 10px; visibility: hidden; }
  .check .accessory.checked { visibility: visible; }
  .held { opacity: 0.45; }
</style>
