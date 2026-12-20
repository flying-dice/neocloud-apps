<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, linkClick } from './attachments.js';
  import { projectPages, showReader } from './projects.svelte.js';
  import { date, pageTree, plural } from './project.js';

  let { project } = $props();
  let rows = $derived(pageTree(projectPages(project.id)));
</script>

<!-- The prototype's Pages view: the tree in reading order, each page indented by its depth, with its trail, its first
     line, its date and its subpages -->
<section class="pj-listing" data-testid="project-pages">
  {#if rows.length}
    <p class="pj-count">{plural(rows.length, 'page')}</p>
    <List mediaList dividers class="pj-rows">
      {#each rows as { page, depth, trail, children } (page.id)}
        <ListItem link="#" title={page.title} header={trail ? `In ${trail}` : undefined}
          text={page.body.split('\n')[0] || undefined}
          footer={date(page.updated) + (children ? ' · ' + plural(children, 'subpage') : '')}
          style="--pj-indent: {Math.min(depth, 8) * 12}px"
          {@attach linkClick(link => showReader(page, link))}
          {@attach itemLink({ role: 'button', 'data-testid': 'page-' + page.id })}>
          {#snippet media()}<span class="pj-tile pj-tile-small"><Icon f7="doc_text" size={15} aria-hidden="true" /></span>{/snippet}
        </ListItem>
      {/each}
    </List>
  {:else}
    <EmptyState glyph="doc_text" title="No Pages" message="Pages for this project appear here." />
  {/if}
</section>
