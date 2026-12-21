<script lang="ts">
  import { attrs } from './attrs.ts';
  import { middleCut } from './middle.ts';
  import KeyBar from './KeyBar.svelte';
  import StatusStrip from './StatusStrip.svelte';
  import { isLive, nextStep, sentence } from './session.ts';
  import { app, askToEnd, copy, focus, newSession, pasteFromClipboard, restart, scrollToLatest, show, titleOf, type Session } from './terminal.svelte.ts';

  // The open session: its output on the page's own ground (decisions/002), typing to its shell, the keys a touch
  // keyboard lacks on top of the keyboard (decisions/003), and, when the shell isn't simply running, one sentence where
  // the typing happens (decisions/004).
  let { session }: { session: Session } = $props();
  const live = $derived(isLive(session.state));
  const failed = $derived(session.state.kind === 'failed');
  const title = $derived(titleOf(session));
</script>

<!-- The title small and centred (rule 1). A phone's back button is the chevron alone, as Messages', so the title has
     the room. -->
<nc-screen title={title} ground="plain" back-button-display-mode="minimal" data-screen="session" data-testid="session-screen">
  <!-- Cut in the middle, as the list cuts it, so the folder stays (decisions/008); the bar only cuts the end. The hidden
       copy gives the bar the whole title's width, so it centres or fits the title as it would its own. -->
  <span slot="title-view" class="title">
    <span class="whole" aria-hidden="true">{title}</span>
    {#key title}<span class="shown" {@attach middleCut(title)}></span>{/key}
  </span>
  {#if !app.compact}
    <!-- As iPadOS Notes: give the session the whole window, and bring the list back (story 020). -->
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
    <!-- iPad: New Session is the outermost item of the rightmost panel (rule 20). -->
    <nc-bar-item system-item="add" aria-label="New Session" data-testid="new-session" onclick={newSession}></nc-bar-item>
  {/if}
  <!-- ⋯ holds the rest (rule 4): copy and paste (story 010), what the session runs in (story 014), and ending it (019). -->
  <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
    <nc-action inline>
      <nc-action title="Copy" symbol="doc.on.doc" disabled={!session.selected || undefined} onselect={() => copy(session.n)}></nc-action>
      <nc-action title="Paste" symbol="doc.on.clipboard" disabled={!live || undefined} onselect={() => pasteFromClipboard(session.n)}></nc-action>
    </nc-action>
    <nc-action title="Session Info" symbol="info.circle" onselect={() => (app.info = session.n)}></nc-action>
    <nc-action inline>
      <nc-action title="End Session" symbol="xmark.circle" destructive onselect={() => askToEnd(session.n)}></nc-action>
    </nc-action>
  </nc-bar-item>

  <div class="page">
    {#if failed}
      <!-- A start that failed leaves no output: an empty page that says why, and Try Again (story 006). -->
      <nc-content-unavailable-view class="failed" image="exclamationmark.triangle" text="Couldn’t Start the Shell" secondary-text={sentence(session.state)}>
        <nc-button class="again" {@attach attrs({ configuration: 'bordered' })} button-size="small" title="Try Again" onprimaryActionTriggered={() => restart(session.n)}></nc-button>
      </nc-content-unavailable-view>
    {:else}
      <div class="output" class:inset={!app.typing && !sentence(session.state)}>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (xterm's own input takes the keys) -->
        <div class="terminal" data-testid="terminal" {@attach element => show(session.n, element)} onclick={() => focus(session.n)}></div>
        {#if !session.atLatest}
          <!-- Story 003: back to the newest line in one step, while scrolled back. -->
          <button type="button" class="latest" aria-label="Scroll to Latest" data-testid="latest" onclick={() => scrollToLatest(session.n)}>
            <nc-image-view image="arrow.down" tint-color="tintColor" aria-hidden="true"></nc-image-view>
          </button>
        {/if}
      </div>
      {#if app.typing && live}<KeyBar n={session.n} />{/if}
      {#if sentence(session.state) && !app.typing}
        <StatusStrip state={session.state} action={nextStep(session.state)} onact={() => restart(session.n)} />
      {/if}
    {/if}
  </div>
</nc-screen>

<style>
  .title { display: grid; min-width: 0; overflow: hidden; white-space: nowrap; font: var(--nc-font-headline);
    letter-spacing: var(--nc-tracking-headline); }
  .title > span { grid-area: 1 / 1; min-width: 0; overflow: hidden; }
  .whole { visibility: hidden; }
  /* The space between the bar and the window's foot, all of it the session's (the strip runs on under the home indicator). */
  .page { display: flex; flex-direction: column; height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px)); }
  .output { position: relative; flex: 1; min-height: 0; }
  /* Above the home indicator when nothing else sits there. */
  .output.inset { padding-bottom: var(--nc-safe-area-bottom, env(safe-area-inset-bottom, 0px)); }
  .terminal { box-sizing: border-box; height: 100%; padding: 6px 8px; overflow: hidden; cursor: text; }
  .terminal :global(.xterm-host), .terminal :global(.xterm) { height: 100%; }
  .terminal :global(.xterm .xterm-viewport) { background-color: transparent; }
  .latest { position: absolute; right: 16px; bottom: 16px; display: grid; place-items: center;
    width: 44px; height: 44px; padding: 0; border: 0.5px solid var(--nc-color-separator); border-radius: 50%; cursor: pointer;
    background: light-dark(#f9f9f9, #1c1c1e); }
  .output.inset .latest { bottom: calc(16px + var(--nc-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
  .latest nc-image-view { width: 17px; height: 17px; }
  .latest:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
  /* Above the home indicator, and 12 pt above the middle of its space, as SwiftUI's ContentUnavailableView sits
     (measured on the prototype). */
  /* The button 20 pt under the sentence, as the prototype's. */
  .again { margin-top: 20px; }
  .failed { box-sizing: border-box; height: 100%; padding-bottom: calc(24px + var(--nc-safe-area-bottom, env(safe-area-inset-bottom, 0px))); }
</style>
