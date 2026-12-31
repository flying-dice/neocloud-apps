<script lang="ts">
  import ItemBar from './ItemBar.svelte';
  import { dockerDown } from './model.ts';
  import { app, followLog, openPlace, readLog } from './store.svelte.ts';

  // The server's log: a page of text on the white ground (STYLE-GUIDE rule 10), monospaced, selectable, starting at the
  // end. A failed read keeps the last text and says so, with Try Again (story 013). On iPad in the item column.
  const down = $derived(!!app.server && dockerDown(app.server));
  const none = $derived(!app.server || app.server.state === 'absent' || (app.log.lines !== null && !app.log.lines.length));

  $effect(() => followLog());

  /** Starts at the end, as a log is read: the screen scrolls to the bottom once the text is in. */
  const atEnd = (text: HTMLElement) => {
    $effect(() => {
      void app.log.lines;
      let scroller: HTMLElement | null = text;
      while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(scroller).overflowY))) {
        scroller = (scroller.assignedSlot ?? scroller.parentElement ?? (scroller.getRootNode() as ShadowRoot).host ?? null) as HTMLElement | null;
      }
      scroller?.scrollTo({ top: scroller.scrollHeight });
    });
  };
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <nc-content-unavailable-view class="centered" class:no-button={!attributes['button-title']} {...attributes}></nc-content-unavailable-view>
{/snippet}

<nc-screen title="Log" ground="plain" data-screen="log" data-testid="log">
  <ItemBar />
  {#if app.load === 'unavailable'}
    {@render empty({ image: 'globe', text: 'Hosting Unavailable', 'secondary-text': app.unavailable })}
  {:else if down}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Docker Isn’t Answering', 'secondary-text': 'The log can’t be read until Docker answers. You can choose another Docker in Settings.',
      'button-title': 'Open Settings', 'button-style': 'gray', onbuttonTapped: () => openPlace('settings') })}
  {:else if none}
    {@render empty({ image: 'doc.text', text: 'No Log', 'secondary-text': 'The server has no container. It writes here once a site is on.' })}
  {:else if app.log.lines === null && app.log.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'The Log Couldn’t Be Read', 'secondary-text': 'The node didn’t answer. Try again in a moment.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: readLog })}
  {:else if app.log.lines === null}
    {@render empty({ configuration: 'loading', text: 'Reading the Log' })}
  {:else}
    <div class="page">
      {#if app.log.failed}
        <div class="failed" role="alert">
          <nc-image-view image="exclamationmark.triangle.fill" tint-color="systemOrange" aria-hidden="true"></nc-image-view>
          <span>The log couldn’t be read. This is what it said last.</span>
          <!-- A 44 pt target, though its words are small. -->
          <button type="button" onclick={readLog}>Try Again</button>
        </div>
      {/if}
      <pre class="log" {@attach atEnd}>{app.log.lines.join('\n')}</pre>
    </div>
  {/if}
</nc-screen>

<style>
  /* The prototype's page of text: 16 pt from the screen's edges, 12 pt between the warning and the text. */
  .page { padding: 16px; }
  /* SwiftUI's footnote, monospaced: 13 pt SF Mono on 18 pt lines (measured: 17 lines in 304 pt). */
  .log { margin: 0; font: 13px/18px ui-monospace, 'SF Mono', Menlo, monospace; white-space: pre-wrap; overflow-wrap: anywhere;
    color: var(--nc-color-label); user-select: text; -webkit-user-select: text; }
  .failed { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; margin-bottom: 12px;
    font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .failed button { min-width: 44px; min-height: 44px; padding: 0; border: 0; background: none; font: var(--nc-font-subheadline); color: var(--nc-tint); cursor: pointer; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* Measured against the prototype: SwiftUI sets an empty state with no button 10 pt higher than the kit centres it. */
  .centered.no-button { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 20px); }
</style>
