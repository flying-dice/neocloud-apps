<script>
  import Glyph from './Glyph.svelte';
  import { appGlyph } from '../../icons.js';

  let { icon, color } = $props();
</script>

<span class="app-icon" data-testid="app-glyph" style:--icon={color}>
  <Glyph name={appGlyph(icon)} size={32} />
</span>

<style>
  .app-icon {
    width: 64px; height: 64px; border-radius: 15px; display: flex; align-items: center; justify-content: center;
    color: #fff; box-shadow: 0 6px 16px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.25);
    background: linear-gradient(160deg, color-mix(in srgb, var(--icon) 75%, #fff), var(--icon));
  }
  :global(.home-app:active) .app-icon { transform: scale(0.94); filter: brightness(0.9); }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .app-icon { transition: transform 120ms ease-out, filter 120ms ease-out; }
  }
</style>
