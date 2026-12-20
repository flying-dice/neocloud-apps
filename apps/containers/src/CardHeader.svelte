<script lang="ts">
  import Tile, { type TileWeight } from './Tile.svelte';
  import type { TileAction } from './types.ts';

  /**
   * The top of an item's card (decision 008), as Assistants' card (iOS 18 Contacts'): its 64 pt picture, its name in
   * Contacts' large regular type, a grey line beneath, then its action tiles, on the grouped ground (no gradient: the bar
   * stays the house's one colour). Each tile is a filled symbol over a word, 58 pt tall, white with the tint's glyph,
   * dimmed (and disabled) when it doesn't apply. `note`: what this node's Docker doesn't share, one grey line under the
   * tiles (story 025); the header then sits tighter, as the prototype's does.
   */
  interface Props { symbol: string; color: string; busy?: boolean; label?: string; title: string; subtitle: string; tiles?: TileAction[]; note?: string | null; weight?: TileWeight }
  let { symbol, color, busy = false, label, title, subtitle, tiles = [], note = null, weight }: Props = $props();
  const capitalised = (text: string) => text.replace(/\b\w/g, letter => letter.toUpperCase());
</script>

<header class="card-header" class:tiled={tiles.length > 0} class:noted={!!note}>
  <Tile {symbol} {color} {busy} {label} {weight} size={64} />
  <h1>{title}</h1>
  <p class="subtitle">{subtitle}</p>
  {#if tiles.length}
    <div class="tiles" style:grid-template-columns="repeat({tiles.length}, 1fr)">
      {#each tiles as tile (tile.title)}
        <button type="button" class="tile" aria-label={capitalised(tile.title)} disabled={tile.enabled === false || undefined} onclick={() => tile.onselect()}>
          <nc-image-view image={tile.symbol} tint-color={tile.enabled === false ? 'tertiaryLabel' : 'tintColor'} point-size="20" aria-hidden="true"></nc-image-view>
          <span>{tile.title}</span>
        </button>
      {/each}
    </div>
  {/if}
  {#if note}<p class="note">{note}</p>{/if}
</header>

<style>
  /* Measured on the prototype's cards: the picture 43 pt below the bar (54 without tiles), the name 14 pt under it, the
     grey line 4 pt under the name, the tiles 18 pt under that, 8 pt apart, 16 pt from the window's edges. */
  .card-header { display: grid; justify-items: center; padding: 54px 16px 11px; text-align: center; }
  .card-header.tiled { padding: 43px 16px 0; }
  h1 { margin: 14px 0 0; max-width: 100%; font: var(--nc-font-large-title); font-size: 36px; font-weight: 400; line-height: 43px; color: var(--nc-color-label);
    overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; user-select: text; }
  .subtitle { margin: 4px 0 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .tiles { display: grid; gap: 8px; width: 100%; margin-top: 18px; }
  .tile { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 58px; padding: 0; border: 0; border-radius: 12px;
    background: var(--nc-color-secondary-system-grouped-background, #fff); color: var(--nc-tint); font: var(--nc-font-caption1); cursor: pointer; }
  .tile nc-image-view { height: 24px; display: grid; place-items: center; }
  .tile:disabled { color: var(--nc-color-tertiary-label); cursor: default; }
  .tile:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
  /* With a line under the tiles, the prototype's header sits 9 pt lower with its name at 60 %, and the line 20 pt below. */
  .card-header.noted { padding-top: 52px; }
  .noted h1 { font-size: 21.6px; line-height: 26px; }
  .note { margin: 20px 16px 8px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
</style>
