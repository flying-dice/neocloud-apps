<script>
  import AppGlyph from '../atoms/AppGlyph.svelte';

  let { app, tabStop, keepSearch, launch } = $props();
</script>

<button type="button" class="home-app" data-app={app.id} data-testid="home-{app.id}"
  tabindex={tabStop ? 0 : -1} title={app.description} onmousedown={keepSearch}
  onclick={event => launch(app.id, event.detail === 0)}>
  <AppGlyph icon={app.icon} color={app.color} />
  <span class="label">{app.title}</span>
</button>

<style>
  /* The launcher's own icons: the app's colour as a lit tile, its symbol in white, the title on the wallpaper. */
  .home-app {
    /* The SwiftUI tile's own space: 4 above the icon, and below the title room for its open-app dot. The 18-pixel
       row gap stays between tiles. */
    all: unset; box-sizing: border-box; cursor: pointer; display: flex; flex-direction: column; align-items: center;
    gap: 7px; width: min(100%, 112px); padding: 4px 0 11px; justify-self: center; border-radius: 16px; outline-offset: 4px;
  }
  .home-app:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
  .label {
    color: #fff; font-size: var(--nc-footnote); line-height: var(--nc-footnote-line); font-weight: 500; text-align: center;
    /* Proposal: a tight dark halo keeps the white title legible where it crosses the gold and pink regions. */
    text-shadow: 0 0.5px 1.5px rgb(0 0 0 / 0.75), 0 0 4px rgb(0 0 0 / 0.45); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  /* The button is the only hit target: a pressed icon's transform must not move a touch's target between touchend and
     click, which Framework7's touch module would treat as two targets and drop the click. */
  .home-app :global(*) { pointer-events: none; }
</style>
