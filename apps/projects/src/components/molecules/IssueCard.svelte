<script>
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import IssueTag from '../atoms/IssueTag.svelte';
  import { itemLink, linkClick } from '../../attachments.js';
  import { contextMenu } from '../../contextmenu.js';
  import { issueLabel } from '../../project.js';

  let { issue, dragging, onopen, onmenu, ondrag } = $props();
</script>

<ListItem link="#" class={dragging ? 'pj-card pj-dragging' : 'pj-card'} draggable="true"
  data-testid={'issue-card-' + issue.key} ondragstart={event => ondrag(event, issue)}
  {@attach linkClick(link => onopen(issue, link))}
  {@attach itemLink({ role: 'button', 'aria-label': issueLabel(issue), 'data-testid': 'open-issue-' + issue.key })}
  {@attach contextMenu(() => onmenu(issue))}>
  {#snippet header()}<span class="pj-key">{issue.key}</span>{/snippet}
  {#snippet title()}<span class="pj-card-title">{issue.title}</span>{/snippet}
  {#snippet footer()}
    <span class="pj-tags">
      <IssueTag {issue} kind="priority" />
      <IssueTag {issue} kind="type" />
    </span>
  {/snippet}
</ListItem>
