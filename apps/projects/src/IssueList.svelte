<script lang="ts">
  import { app, openItem } from './store.svelte.ts';
  import { STATUSES, issueLine, issuesIn } from './model.ts';
  import { issueMenu, justHeld } from './menus.ts';
  import { draggable, dropsTo } from './drag.ts';
  import TwoLines from './TwoLines.svelte';
  import QuickAdd from './QuickAdd.svelte';
  import Unavailable from './Unavailable.svelte';
  import type { Project } from './types.ts';

  // A project's issues, one status after another (Reminders' sections): each status's name and count, then its issues,
  // high priority first. A new issue's title is typed in place at the end of To Do.
  let { project }: { project: Project } = $props();
  const any = $derived(app.workspace.issues.some(issue => issue.project_id === project.id));
  const isOpen = (id: number) => !app.compact && app.item?.kind === 'issue' && app.item.id === id;
</script>

{#if any || app.adding}
  <nc-list>
    {#each STATUSES as status (status.id)}
      {@const issues = issuesIn(app.workspace, project.id, status.id)}
      <nc-section {@attach dropsTo(status.id)}>
        <!-- The status's name with how many issues it holds, the count at the header's trailing edge. -->
        <div slot="header" class="status-header" aria-label={`${status.title}, ${issues.length}`}>
          <span>{status.title}</span><span class="count">{issues.length}</span>
        </div>
        {#each issues as issue (issue.id)}
          <nc-row aria-label={`${issue.title}, ${issueLine(issue)}`} accessory="chevron" current={isOpen(issue.id) || undefined}
            data-testid={'issue-' + issue.key} onselect={() => { if (!justHeld()) openItem({ kind: 'issue', id: issue.id }); }} {@attach issueMenu(issue.id)} {@attach draggable(issue.id)}>
            <TwoLines title={issue.title} lines={3} subtitle={issueLine(issue)} />
            <nc-action swipe="trailing" title="Delete" symbol="trash" destructive
              onselect={() => (app.alert = { kind: 'delete-issue', id: issue.id })}></nc-action>
          </nc-row>
        {/each}
        {#if app.adding && status.id === 'todo'}
          <QuickAdd />
        {:else if !issues.length}
          <nc-row aria-label="No Issues" disabled><span class="none">No Issues</span></nc-row>
        {/if}
      </nc-section>
    {/each}
  </nc-list>
{:else}
  <Unavailable image="checkmark.square" text="No Issues" secondary="Issues you add appear here." below={73} />
{/if}

<style>
  /* While an issue is dragged over a status that can take it, its group is outlined. */
  nc-section[data-drop-target] { outline: 2px solid var(--nc-tint); outline-offset: 2px; border-radius: 12px; }
  /* The grouped header's type and place (the kit's groupedHeader: footnote, uppercase, secondary), its count trailing. */
  .status-header { display: flex; justify-content: space-between; align-items: baseline; box-sizing: border-box; padding-top: 17px; padding-bottom: 6px;
    font: var(--nc-font-footnote); line-height: 16px; color: var(--nc-color-secondary-label); text-transform: uppercase; }
  .count { font-variant-numeric: tabular-nums; }
  .none { display: block; padding: 11px 0; font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-secondary-label); }
</style>
