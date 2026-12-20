<script lang="ts">
  import { app, openItem } from './store.svelte.ts';
  import { ago, firstLine, pageOrdinal, tree } from './model.ts';
  import TwoLines from './TwoLines.svelte';
  import Unavailable from './Unavailable.svelte';
  import type { Project } from './types.ts';

  // A project's pages as a tree: each page in the order made, followed by the pages under it, a step further in. A row is
  // a page's title over when it changed and the start of its text, as Notes lists a note (STYLE-GUIDE rule 11).
  let { project }: { project: Project } = $props();
  const rows = $derived(tree(app.workspace, project.id));
  const isOpen = (id: number) => !app.compact && app.item?.kind === 'page' && app.item.id === id;
</script>

{#if rows.length}
  <nc-list>
    <nc-section>
      {#each rows as { page, depth } (page.id)}
        {@const when = ago(page.updated)}
        {@const start = firstLine(page.body)}
        <nc-row aria-label={[page.title, when, start].filter(Boolean).join(', ')} accessory="chevron" current={isOpen(page.id) || undefined}
          style:--depth={depth} data-testid={'page-' + pageOrdinal(app.workspace, page)} onselect={() => openItem({ kind: 'page', id: page.id })}>
          <span class="indent"><TwoLines title={page.title} bold lead={when} subtitle={start} /></span>
        </nc-row>
      {/each}
    </nc-section>
  </nc-list>
{:else}
  <Unavailable image="doc.text" text="No Pages" secondary="Pages you write appear here." below={73} />
{/if}

<style>
  /* A page under another sits 20 pt further in, its separator too. */
  .indent { display: block; width: 100%; min-width: 0; padding-inline-start: calc(var(--depth) * 20px); box-sizing: border-box; }
</style>
