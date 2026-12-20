<script lang="ts">
  /**
   * A row's content beside a picture, as Settings and Messages' pickers set one: a 32 pt tile (or a round 40 pt
   * picture, `avatar`) centred on the title and the line under it, and, for a row that opens and closes (`expand`), a
   * circled chevron at its end. Put it in an `nc-row`. `disabled` dims it, as a List button that can't be chosen.
   */
  interface Props { image: string; title: string; subtitle?: string | null; avatar?: boolean; width?: number; disabled?: boolean; expand?: boolean | null }
  let { image, title, subtitle, avatar = false, width, disabled = false, expand = null }: Props = $props();
</script>

<span class="tile-row" class:big={avatar} class:disabled class:expands={expand != null} style:--avatar-width={width ? width + 'px' : undefined}>
  <img class="tile" class:round={avatar && !width} src={image} alt="" width={avatar ? width ?? 40 : 32} height={avatar ? 40 : 32} />
  <span class="title">{title}</span>
  {#if subtitle}<span class="subtitle">{subtitle}</span>{/if}
  {#if expand != null}
    <nc-image-view class="expand" image={expand ? 'chevron.down.circle' : 'chevron.right.circle'} tint-color="secondaryLabel" point-size="22" aria-hidden="true"></nc-image-view>
  {/if}
</span>

<style>
  /* The 32 pt icon centred on the two lines beside it, 11 pt above and below (Settings' rows). */
  .tile-row { display: grid; grid-template-columns: 32px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 14px;
    align-items: center; width: 100%; padding: 11px 0; }
  .tile { grid-row: 1 / 3; align-self: center; border-radius: 7px; }
  .title { font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .subtitle { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tile-row:not(:has(.subtitle)) .tile { grid-row: 1; }
  .big { grid-template-columns: var(--avatar-width, 40px) minmax(0, 1fr); column-gap: 12px; }
  /* 2 pt between the title and the line under it, as a SwiftUI VStack sets them (61 pt rows in New Chat). */
  .tile-row:has(.subtitle) { row-gap: 2px; }
  .disabled { opacity: 0.45; }
  .expands { grid-template-columns: 32px minmax(0, 1fr) auto; }
  .big.expands { grid-template-columns: var(--avatar-width, 40px) minmax(0, 1fr) auto; }
  .round { border-radius: 50%; }
  .expand { grid-column: 3; grid-row: 1 / 3; align-self: center; margin-inline-end: 4px; }
</style>
