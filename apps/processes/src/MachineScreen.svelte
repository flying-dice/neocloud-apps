<script lang="ts">
  import MoreMenu from './MoreMenu.svelte';
  import PartRow, { partTile } from './PartRow.svelte';
  import FailedNotice from './FailedNotice.svelte';
  import Unavailable from './Unavailable.svelte';
  import { PARTS, PLACES, machineCPU, summary } from './model.ts';
  import { app, openPart } from './store.svelte.ts';
  import type { Part } from './types.ts';

  // This Machine, as Settings: grouped rows, each part with its tile, its figure in grey and how full it is (story 011);
  // each opens its detail (story 012). ⋯ has Refresh Now and Refresh.
  const PARTS_SHOWN: Part[] = ['processor', 'load', 'memory', 'swap', 'disks', 'network'];
  const label = (part: Part) => {
    const shown = app.machine && summary(part, app.machine);
    return [PARTS[part].title, shown?.value, shown?.detail].filter(Boolean).join(', ');
  };
</script>

{#snippet row(part: Part)}
  <nc-row aria-label={label(part)} current={(!app.compact && app.part === part) || undefined} data-testid={'part-' + part} onselect={() => openPart(part)}
    {@attach partTile(part)}>
    <PartRow {part} summary={summary(part, app.machine!)} chevron={app.compact} />
  </nc-row>
{/snippet}

<nc-screen title={PLACES.machine.title} data-screen="machine" data-testid="machine">
  <MoreMenu />
  {#if app.phase === 'loading'}
    <div class="centered"><div class="loading" role="progressbar" aria-label="Reading the Machine…">
      <nc-activity-indicator-view animating aria-hidden="true"></nc-activity-indicator-view><span>Reading the Machine…</span>
    </div></div>
  {:else if app.phase === 'unreachable' || !app.machine}
    <Unavailable search={false} />
  {:else}
    <nc-list>
      {#if app.stale}<nc-section><FailedNotice /></nc-section>{/if}
      <nc-section footer={machineCPU(app.machine) == null ? 'CPU needs two readings. It appears after the next refresh.' : undefined}>
        {#each PARTS_SHOWN as part (part)}{@render row(part)}{/each}
      </nc-section>
      <nc-section>{@render row('about')}</nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  .centered { box-sizing: border-box; display: grid; place-items: center;
    min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .loading { display: grid; justify-items: center; gap: 8px; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
</style>
