<script lang="ts">
  import { isUp, runState } from './model.ts';
  import { app, containerById, recipeById } from './store.svelte.ts';

  // A container's last lines (story 003, decision 006), or a recipe's build output (story 014): a page of text, edge to
  // edge, fixed-width and wrapping, newest at the foot and in view.
  const page = $derived(app.page!);
  const container = $derived(page.kind === 'logs' ? containerById(page.id) : undefined);
  const recipe = $derived(page.kind === 'output' ? recipeById(Number(page.id)) : undefined);
  const lines = $derived(page.kind === 'logs' ? app.logs[page.id] : recipe?.output ?? []);
  const state = $derived(container ? runState(container.state) : null);

  /** Newest in view: the page's foot, once the lines overflow and as new ones arrive. */
  function newest(element: HTMLElement) {
    lines; // follows the lines
    requestAnimationFrame(() => element.scrollIntoView({ block: 'end' }));
  }
</script>

<nc-screen title={page.kind === 'logs' ? 'Logs' : 'Build Output'} ground="plain" data-screen="text" data-testid="text">
  {#if page.kind === 'logs' && lines === null}
    <nc-content-unavailable-view class="centered" configuration="loading" text="Loading Logs"></nc-content-unavailable-view>
  {:else if page.kind === 'logs' && !lines?.length}
    <!-- Nothing written yet: said in the middle of the page, as an empty place is. -->
    <nc-content-unavailable-view class="centered raised" image="text.page" text="No Output" secondary-text={`${container?.name ?? 'It'} hasn’t written anything yet.`}></nc-content-unavailable-view>
  {:else}
    <div class="text" {@attach newest}>
      {#if container && state && !isUp(state)}
        <p class="note"><nc-image-view image="info.circle" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view><span>{container.name} is {state === 'paused' ? 'paused' : 'stopped'}. These are its last lines.</span></p>
      {/if}
      {#if recipe?.building}
        <p class="note"><nc-activity-indicator-view animating aria-hidden="true"></nc-activity-indicator-view><span>Building…</span></p>
      {/if}
      <pre>{(lines ?? []).slice(-200).join('\n')}</pre>
    </div>
  {/if}
</nc-screen>

<style>
  /* As SwiftUI sets ContentUnavailableView on a page without search: about 12 pt above the middle (measured). */
  .raised { position: relative; top: -12px; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .text { display: grid; gap: 12px; padding: 12px 16px; }
  .note { display: flex; align-items: center; gap: 6px; margin: 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .note nc-image-view { width: 14px; height: 14px; }
  /* 12 pt monospaced, as the prototype's logs. */
  pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px "SF UI Mono", "UIKit Mono", ui-monospace, Menlo, monospace; color: var(--nc-color-label); user-select: text; }
</style>
