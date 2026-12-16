<script>
  import { untrack } from 'svelte';
  import { phone } from './viewport.svelte.js';
  import { fitFloat } from './layout.js';
  import { desktop, save } from './desktop.svelte.js';
  import AppWindow from './AppWindow.svelte';

  import { pinScroll } from './pin.js';

  const snap = $derived(desktop.snap.box);

  let previousStage;
  $effect(() => {
    const { w, h } = desktop.stage;
    if (!w || !h || phone.current || !desktop.restored) return;
    const previous = previousStage;
    previousStage = { w, h };
    if (!previous || (previous.w === w && previous.h === h)) return;
    untrack(() => {
      for (const win of desktop.windows) {
        if (win.mode === 'float') Object.assign(win, fitFloat(win, w, h));
      }
      save();
    });
  });
</script>

<!-- The windows, in the order they opened (their iframes never move); `z` stacks them. -->
<section class="stage" class:busy={desktop.dragging} aria-label="Windows" data-testid="desktop-stage" onscroll={pinScroll}
  bind:clientWidth={desktop.stage.w} bind:clientHeight={desktop.stage.h}>
  <div class="snap-preview" class:shown={desktop.snap.shown} aria-hidden="true" data-testid="snap-preview"
    style:left={snap ? `${snap.x}px` : null} style:top={snap ? `${snap.y}px` : null}
    style:width={snap ? `${snap.w}px` : null} style:height={snap ? `${snap.h}px` : null}
    style:z-index={desktop.snap.shown ? desktop.zTop + 1 : null}></div>
  {#each desktop.windows as win (win.id)}
    <AppWindow {win} />
  {/each}
</section>

<style>
  /* clip, not hidden: a window reaching past the edge must never scroll the desktop to show its iframe */
  .stage {
    position: absolute; pointer-events: none; overflow: clip;
    inset: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);
  }
  /* Where a dragged window will snap, shown before it is let go, above every window and never hit-tested. Proposal
     (not approved): one glass layer, a 2.5-pixel white outline over a 5-pixel dark one, so it reads over any app. */
  .snap-preview {
    position: absolute; box-sizing: border-box; border-radius: var(--window-radius); pointer-events: none;
    background: rgb(255 255 255 / 0.12); border: 2.5px solid #fff; box-shadow: inset 0 0 0 2.5px rgb(0 0 0 / 0.55);
    backdrop-filter: saturate(180%) blur(16px);
    opacity: 0; transform: scale(0.97);
    transition: opacity 0.15s ease, transform 0.15s ease, left 0.15s ease, top 0.15s ease, width 0.15s ease, height 0.15s ease;
  }
  .snap-preview.shown { opacity: 1; transform: none; }
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    .snap-preview { background: rgb(128 128 128 / 0.5); backdrop-filter: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .snap-preview { transition: none; }
  }
  /* a phone: edge to edge, with no frame, wallpaper or band around the app */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .stage { inset: 0; }
  }
</style>
