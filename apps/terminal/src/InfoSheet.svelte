<script lang="ts">
  import { FOLDER, SCROLLBACK, SHELL, TERMINAL_TYPE, sizeText, word } from './session.ts';
  import { app, sessionByN } from './terminal.svelte.ts';

  // Session Info (story 014): what the session runs in, read-only, as iOS 18 Settings' About lists values. The live
  // session, so the size follows the window while the sheet is open. Done closes it.
  let shown: number | null = $state(null);
  $effect(() => { if (app.info != null) shown = app.info; });
  const session = $derived(sessionByN(shown));
  // A session that couldn't start runs in nothing, so none of these is claimed for it.
  const ranIn = (value: string) => (session?.state.kind === 'failed' ? 'Unavailable' : value);
</script>

{#if shown != null && session}
  <nc-sheet presented={app.info != null || undefined} modal-presentation-style="formSheet" detents="large" data-testid="info-sheet"
    ondidDismiss={() => { app.info = null; shown = null; }}>
    <nc-stack>
      <nc-screen title="Session Info">
        <nc-bar-item system-item="done" prominent data-testid="info-done" onclick={() => (app.info = null)}></nc-bar-item>
        <nc-list>
          <nc-section>
            <nc-row text="Shell" value={ranIn(SHELL)}></nc-row>
            <nc-row text="Started In" value={ranIn(FOLDER)}></nc-row>
            <nc-row text="Terminal Type" value={ranIn(TERMINAL_TYPE)}></nc-row>
          </nc-section>
          <nc-section footer="Closing Terminal ends its sessions.">
            <nc-row text="Size" value={sizeText(session.columns, session.rows)}></nc-row>
            <nc-row text="Scrollback" value={`${SCROLLBACK.toLocaleString('en')} lines`}></nc-row>
            <nc-row text="Status" value={word(session.state)}></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
  </nc-sheet>
{/if}
