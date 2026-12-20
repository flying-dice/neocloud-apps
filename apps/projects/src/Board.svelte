<script lang="ts">
  import { app, openItem } from './store.svelte.ts';
  import { STATUSES, issueLine, issuesIn } from './model.ts';
  import { issueMenu, justHeld } from './menus.ts';
  import { draggable, dropsTo } from './drag.ts';
  import TwoLines from './TwoLines.svelte';
  import QuickAdd from './QuickAdd.svelte';
  import type { Project } from './types.ts';

  // Reminders' View as Columns: each status a column of its issues in a rounded group, side by side. The three share the
  // width when each gets at least 240 points (an iPad, whose board has the window: decision 008); where they don't fit
  // (a phone), each column is narrower than the space and the next one peeks, and the columns scroll sideways inside
  // their own space; the screen never does (story 004).
  let { project }: { project: Project } = $props();
  const isOpen = (id: number) => app.item?.kind === 'issue' && app.item.id === id;
</script>

<div class="board" data-testid="board">
  {#each STATUSES as status (status.id)}
    {@const issues = issuesIn(app.workspace, project.id, status.id)}
    <section class="column" aria-label={status.title} {@attach dropsTo(status.id)}>
      <div class="header" aria-label={`${status.title}, ${issues.length}`}><span>{status.title}</span> <span class="count">{issues.length}</span></div>
      <div class="group">
        {#each issues as issue (issue.id)}
          <button type="button" class="card" class:open={isOpen(issue.id)} aria-label={`${issue.title}, ${issueLine(issue)}`}
            data-testid={'issue-' + issue.key} onclick={() => { if (!justHeld()) openItem({ kind: 'issue', id: issue.id }); }} {@attach issueMenu(issue.id)} {@attach draggable(issue.id)}>
            <TwoLines title={issue.title} lines={3} subtitle={issueLine(issue)} />
          </button>
        {/each}
        {#if app.adding && status.id === 'todo'}
          <div class="card adding"><QuickAdd bare /></div>
        {:else if !issues.length}
          <div class="card none">No Issues</div>
        {/if}
      </div>
    </section>
  {/each}
</div>

<style>
  /* Each column 320 pt where three don't fit beside each other (the next peeks), else a third of the width each. */
  .board { --gap: 12px; --inset: 16px; display: flex; gap: var(--gap); overflow-x: auto; overscroll-behavior: none; scroll-snap-type: x mandatory;
    scroll-padding-inline: var(--inset); padding: 0 var(--inset) 16px; scrollbar-width: none; container-type: inline-size; }
  .board::-webkit-scrollbar { display: none; }
  .column { flex: none; width: min(320px, calc(100cqw - 40px)); scroll-snap-align: start; display: flex; flex-direction: column; gap: 6px; }
  @container (min-width: 744px) { .column { width: calc((100cqw - 2 * var(--gap)) / 3); } }
  .header { display: flex; justify-content: space-between; padding: 14px 16px 0; font: var(--nc-font-footnote); line-height: 16px;
    color: var(--nc-color-secondary-label); text-transform: uppercase; }
  .count { font-variant-numeric: tabular-nums; }
  .group { border-radius: 10px; overflow: hidden; background: var(--nc-color-secondary-system-grouped-background); }
  /* While an issue is dragged over a column that can take it, the column is outlined. */
  .column[data-drop-target] .group { outline: 2px solid var(--nc-tint); outline-offset: -2px; }
  .card { display: block; position: relative; width: 100%; box-sizing: border-box; margin: 0; padding: 0 16px; border: 0; border-radius: 0;
    background: var(--nc-color-secondary-system-grouped-background); text-align: start; color: inherit; font: inherit; cursor: pointer;
    --two-lines-padding: 11px; }
  .card + .card::before { content: ''; position: absolute; top: 0; left: 16px; right: 0; height: var(--nc-hairline, 0.33px); background: var(--nc-color-separator); }
  .card.open { background: var(--nc-color-system-gray4); }
  .card:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: -2px; }
  .none { padding: 11px 16px; font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-secondary-label); cursor: default; }
  .adding { cursor: auto; }
</style>
