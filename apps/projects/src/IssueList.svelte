<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import EmptyState from './EmptyState.svelte';
  import IssueTag from './components/atoms/IssueTag.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { issueForm } from './projects.svelte.js';
  import { plural, statuses, typeLook } from './project.js';

  let { issues } = $props();
</script>

<!-- The prototype's Issues view: each issue's type tile, title and priority, its key and status under them -->
<section class="pj-listing" data-testid="project-issues">
  {#if issues.length}
    <p class="pj-count">{plural(issues.length, 'issue')}, oldest first</p>
    <List mediaList dividers class="pj-rows">
      {#each issues as issue (issue.id)}
        <ListItem link="#" title={issue.title} footer={`${issue.key} · ${statuses[issue.status]}`}
          {@attach linkClick(link => issueForm(issue, link))}
          {@attach itemLink({ role: 'button', 'data-testid': 'list-issue-' + issue.key })}>
          {#snippet media()}
            <span class="pj-tile pj-tile-small"><Icon f7={typeLook[issue.type].symbol} size={15} aria-hidden="true" /></span>
          {/snippet}
          {#snippet after()}<IssueTag {issue} kind="priority" />{/snippet}
        </ListItem>
      {/each}
    </List>
  {:else}
    <EmptyState glyph="checkmark_square" title="No Issues" message="Issues for this project appear here." />
  {/if}
</section>
