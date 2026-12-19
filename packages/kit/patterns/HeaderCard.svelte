<script>
  import { iconTile } from './icon-tile.js';

  /**
   * The card that opens a Settings page (General, Screen Time): its icon large in a tile, its name and one sentence on
   * what the page is for, centred in an inset card.
   */
  let { symbol, tile = 'systemGray', title, description, ...rest } = $props();
</script>

<nc-collection-view list-appearance="insetGrouped" scrolls="false" {...rest}>
  <nc-list-section>
    <nc-collection-view-list-cell selectable="false">
      <div class="card">
        <img src={iconTile(symbol, tile, 58)} alt="" width="58" height="58" />
        <h2>{title}</h2>
        {#if description}<p>{description}</p>{/if}
      </div>
    </nc-collection-view-list-cell>
  </nc-list-section>
</nc-collection-view>

<style>
  /* The kit has no centred header card, so this pattern lays one out with the kit's type and colours. */
  .card { display: grid; justify-items: center; gap: 6px; padding: 18px 16px 20px; text-align: center; }
  h2 { margin: 6px 0 0; font: var(--nc-font-title2-emphasized); }
  p { margin: 0; font: var(--nc-font-subheadline); color: var(--nc-color-label); }
</style>
