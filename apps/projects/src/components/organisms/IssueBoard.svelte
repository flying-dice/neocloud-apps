<script>
  import List from 'framework7-svelte/components/list.svelte';
  import IssueCard from '../molecules/IssueCard.svelte';
  import StatusMark from '../../StatusMark.svelte';
  import { lane, statuses } from '../../project.js';

  let { issues, draggingId, target, onopen, onmenu, ondrag, onover, ondrop, onend, onleave } = $props();
</script>

<!-- The card's board: three lanes on the pane, each its status, title and count over its cards. A card opens its issue;
     its menu opens from the card itself (contextmenu.js); it drags to another lane. -->
<section class="pj-board" aria-label="Issue board" data-testid="project-board" ondragend={onend}
  ondragleave={event => { if (!event.currentTarget.contains(event.relatedTarget)) onleave(); }}>
  {#each Object.entries(statuses) as [status, title] (status)}
    {@const column = lane(issues, status)}
    <section class="pj-lane" class:pj-target={target === status} aria-label={title} data-testid={'lane-' + status}
      ondragover={event => onover(event, status)} ondrop={event => ondrop(event, status)}>
      <h2 class="pj-lane-header">
        <StatusMark {status} />
        <span class="pj-lane-title">{title}</span>
        <span class="pj-lane-count" data-testid={'count-' + status}>{column.length}</span>
      </h2>
      {#if column.length}
        <List class="pj-cards" noChevron>
          {#each column as issue (issue.id)}
            <IssueCard {issue} dragging={draggingId === issue.id}
              {onopen} {onmenu} {ondrag} />
          {/each}
        </List>
      {:else}
        <p class="pj-lane-empty">No Issues</p>
      {/if}
    </section>
  {/each}
</section>
