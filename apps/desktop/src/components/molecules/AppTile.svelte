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
    all: unset; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 7px; width: 96px;
    border-radius: 16px; outline-offset: 4px;
  }
  .home-app:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
  .label {
    color: #fff; font-size: var(--nc-footnote); line-height: var(--nc-footnote-line); font-weight: 500; text-align: center;
    text-shadow: 0 1px 3px rgb(0 0 0 / 0.4); max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home-app { width: min(96px, calc((100% - 12px) / 3)); }
    .label { max-width: 100%; }
  }
</style>
