<script lang="ts">
  import SessionRow from './SessionRow.svelte';
  import { isLive, timeText, word } from './session.ts';
  import { app, askToEnd, newSession, titleOf } from './terminal.svelte.ts';

  // The sessions a window holds, as iOS 18 Messages lists conversations (decisions/001): a plain list, edge to edge.
</script>

<nc-screen title="Sessions" ground="plain" data-screen="sessions">
  <!-- A phone: the primary action top right of the list (rule 4). iPad: in the session's bar (rule 20). -->
  {#if app.compact}
    <nc-bar-item system-item="add" aria-label="New Session" data-testid="new-session" onclick={newSession}></nc-bar-item>
  {/if}
  {#if app.sessions.length}
    <nc-list appearance="plain">
      <nc-section>
        {#each app.sessions as session (session.n)}
          {@const running = session.state.kind === 'running' && !!session.lastLine}
          {@const time = timeText(session.lastOutput)}
          <nc-row current={(!app.compact && app.selection === session.n) || undefined} data-testid={'session-' + session.n}
            aria-label={[titleOf(session), time, running ? session.lastLine : word(session.state)].join(', ')}
            onselect={() => (app.selection = session.n)}>
            <SessionRow title={titleOf(session)} {time} line={running ? session.lastLine : word(session.state)} mono={running}
              live={isLive(session.state)} />
            <!-- Messages' trailing swipe, named for what it does here (story 019). -->
            <nc-action swipe="trailing" title="End" symbol="xmark.circle" destructive onselect={() => askToEnd(session.n)}></nc-action>
          </nc-row>
        {/each}
      </nc-section>
    </nc-list>
  {:else if app.compact}
    <!-- iPad: the session's panel says it ("No Session Open"), so the list doesn't say it twice. -->
    <nc-content-unavailable-view class="fill" image="apple.terminal" text="No Sessions" secondary-text="Sessions you start appear here."></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* The space between the bars; 12 pt above its middle (the kit centres it 4 pt lower than its 16 pt margins would), as SwiftUI's ContentUnavailableView sits (measured on the prototype). */
  .fill { box-sizing: border-box; height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px));
    padding-bottom: 40px; }
</style>
