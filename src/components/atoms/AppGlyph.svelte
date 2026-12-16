<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { appGlyph } from '../../icons.js';

  let { icon, color } = $props();
</script>

<span class="app-icon" data-testid="app-glyph" style:--icon={color}>
  <Icon class="f7-icons" data-glyph={appGlyph(icon)} size={32} aria-hidden="true" />
</span>

<style>
  .app-icon {
    width: var(--tile-icon, 64px); height: var(--tile-icon, 64px); border-radius: calc(var(--tile-icon, 64px) * 0.225); display: flex; align-items: center; justify-content: center;
    color: #fff; box-shadow: 0 6px 16px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.25);
    background: linear-gradient(160deg, color-mix(in srgb, var(--icon) 75%, #fff), var(--icon));
  }
  /* The glyph's ligature is drawn, not written: a tile's text stays its title, which the dev preview's recorder and
     other checks read. */
  .app-icon :global(.f7-icons)::before { content: attr(data-glyph); }
  :global(.home-app:active) .app-icon { transform: scale(0.94); filter: brightness(0.9); }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .app-icon { transition: transform 120ms ease-out, filter 120ms ease-out; }
  }
</style>
