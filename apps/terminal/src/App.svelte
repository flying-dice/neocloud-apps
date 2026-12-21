<script lang="ts">
  import SessionList from './SessionList.svelte';
  import SessionScreen from './SessionScreen.svelte';
  import InfoSheet from './InfoSheet.svelte';
  import { app, askToEnd, copy, end, newSession, send, sessionByN } from './terminal.svelte.ts';

  // Laid out as iOS 18 Messages lays out conversations (decisions/001). iPad (decisions/006): the sessions beside the open
  // session, two columns, as Chats at rest; the session's expand button gives it the whole window (story 020). On a phone:
  // one stack, Sessions › the open session. Going back closes the session's screen, not the session.
  const open = $derived(sessionByN(app.selection));
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    if (event.detail?.screen?.dataset.screen === 'sessions') app.selection = null;
  };

  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // The missing keys ride on the touch keyboard while it is up for a shell (decisions/003): the window says when the
  // keyboard is up, and focus says whether it is a shell's.
  function keyboard(window: HTMLElement) {
    const update = () => { app.typing = window.hasAttribute('keyboard-visible') && !!document.activeElement?.closest('.xterm'); };
    // Focus leaves synchronously when Svelte takes a focused session's terminal out of the page (ending it, story 019),
    // where state may not change: read it once that is done.
    const later = () => queueMicrotask(update);
    const observer = new MutationObserver(update);
    observer.observe(window, { attributes: true, attributeFilter: ['keyboard-visible'] });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => { observer.disconnect(); document.removeEventListener('focusin', later); document.removeEventListener('focusout', later); };
  }

  // A hardware keyboard's shortcuts (story 002): New Session, Session Info, End Session and Copy.
  function shortcuts(event: KeyboardEvent) {
    if (!event.metaKey || event.altKey || event.ctrlKey || app.ending || app.pasting || app.info || app.notice) return;
    const key = event.key.toLowerCase();
    const take = () => { event.preventDefault(); event.stopPropagation(); };
    if (key === 'n') { take(); newSession(); }
    else if (key === 'i' && open) { take(); app.info = open.n; }
    else if (key === 'w' && open) { take(); askToEnd(open.n); }
    else if (key === 'c' && open?.selected) { take(); void copy(open.n); }
  }
</script>

<svelte:document onkeydowncapture={shortcuts} />

<nc-app data-testid="terminal-app" {@attach keyboard}>
  <nc-split-view-controller preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile" preferred-primary-column-width="320"
    display-mode-button-visibility="never" {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <SessionList />
        {#if open}{#key open.n}<SessionScreen session={open} />{/key}{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><SessionList /></nc-stack>
      <nc-stack slot="secondary">
        {#if open}
          {#key open.n}<SessionScreen session={open} />{/key}
        {:else}
          <!-- New Session sits top right of the rightmost panel, with a session open or not (STYLE-GUIDE rule 20). -->
          <nc-screen title="" ground="plain">
            <nc-bar-item system-item="add" aria-label="New Session" data-testid="new-session" onclick={newSession}></nc-bar-item>
            <nc-content-unavailable-view class="fill" image="apple.terminal" text="No Session Open"
              secondary-text={app.sessions.length ? 'Choose a session from the list.' : 'Start a new session to get a shell.'}></nc-content-unavailable-view>
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  <InfoSheet />

  <!-- "End this session?" (story 016, decisions/007): an alert, so Cancel is the default answer. Two things keep the
       answer acting on the right session:
       - The kit sends didDismiss before actionTriggered (a microtask later), as UIKit dismisses before running the
         action, so didDismiss clears app.ending a task later, after the answer has run.
       - {@const} follows app.ending and reads null once it is cleared, so the answer copies it before clearing it. -->
  {#if app.ending != null}
    {@const n = app.ending}
    <nc-alert-controller presented preferred-style="alert" title="End this session?" message="The shell and whatever it is running will stop."
      data-testid="end-alert"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const ending = n; app.ending = null; if (event.detail?.index === 1) end(ending); }}
      ondidDismiss={() => setTimeout(() => (app.ending = null))}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="End Session" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.pasting}
    {@const { n, text, lines } = app.pasting}
    <!-- Story 017: several lines ask first. -->
    <nc-alert-controller presented preferred-style="alert" title={`Paste ${lines} lines?`} message="The shell runs each line as soon as it arrives."
      data-testid="paste-alert"
      onactionTriggered={(event: CustomEvent<{ index: number }>) => { const into = n, pasted = text; app.pasting = null; if (event.detail?.index === 1) send(into, pasted); }}
      ondidDismiss={() => setTimeout(() => (app.pasting = null))}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Paste" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.notice}
    <nc-alert-controller presented preferred-style="alert" title={app.notice.title} message={app.notice.message}
      onactionTriggered={() => (app.notice = null)} ondidDismiss={() => (app.notice = null)}>
      <nc-alert-action title="OK" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  /* The space between the bars; 12 pt above its middle (the kit centres it 4 pt lower than its 16 pt margins would), as SwiftUI's ContentUnavailableView sits (measured on the prototype). */
  .fill { box-sizing: border-box; height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px));
    padding-bottom: 40px; }
</style>
