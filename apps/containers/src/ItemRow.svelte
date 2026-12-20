<script lang="ts">
  import Tile, { type TileWeight } from './Tile.svelte';

  /**
   * An item in a place's list, as Files lists a file (rule 11): its 30 pt picture, its name over a grey line, and on a
   * phone a chevron. A long name shortens in its middle (NFR). `dim`: a dangling image's or a cancelled pull's name in
   * grey. `spinning`: a small spinner before the grey line (a recipe building). Put it in an `nc-row`.
   */
  interface Props { symbol: string; color: string; title: string; detail: string; chevron?: boolean; dim?: boolean; busy?: boolean;
    spinning?: boolean; label?: string; weight?: TileWeight }
  let { symbol, color, title, detail, chevron = false, dim = false, busy = false, spinning = false, label, weight }: Props = $props();

  /** The middle of a long name gives way, as SwiftUI's .truncationMode(.middle): the ends stay readable. */
  function middle(text: string) {
    return (element: HTMLElement) => {
      const fit = () => {
        element.textContent = text;
        if (element.scrollWidth <= element.clientWidth) return;
        let keep = text.length;
        while (keep > 4 && element.scrollWidth > element.clientWidth) {
          keep -= 1;
          const head = Math.ceil(keep / 2), tail = Math.floor(keep / 2);
          element.textContent = text.slice(0, head) + '…' + text.slice(text.length - tail);
        }
      };
      fit();
      const observer = new ResizeObserver(fit);
      observer.observe(element);
      return () => observer.disconnect();
    };
  }
</script>

<span class="item" class:chevron>
  <Tile {symbol} {color} {busy} {label} {weight} />
  <span class="title" class:dim aria-label={title} {@attach middle(title)}></span>
  <span class="detail">{#if spinning}<nc-activity-indicator-view animating style="transform: scale(0.6); margin: -4px -4px -4px -6px" aria-hidden="true"></nc-activity-indicator-view>{/if}<span class="text">{detail}</span></span>
  {#if chevron}<nc-image-view class="disclosure" image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}
</span>

<style>
  /* The prototype's row: the 30 pt tile centred on the name and the line under it, 12 pt between, 13 pt above and below
     (66 pt rows); the separator starts under the name. */
  .item { display: grid; grid-template-columns: 30px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 12px; row-gap: 2px;
    align-items: center; width: 100%; padding: 13px 0; }
  .item.chevron { grid-template-columns: 30px minmax(0, 1fr) auto; }
  .item > :global(.tile) { grid-row: 1 / 3; }
  .title { font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; white-space: nowrap; }
  .title.dim { color: var(--nc-color-secondary-label); }
  .detail { display: flex; align-items: center; gap: 6px; min-width: 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .disclosure { grid-column: 3; grid-row: 1 / 3; width: 8px; height: 13px; margin-inline-start: 8px; }
</style>
