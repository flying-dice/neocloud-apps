<script lang="ts">
  import { app, current, layoutOf } from './store.svelte.ts';
  import AddButton from './AddButton.svelte';

  // The item panel's bar on iPad: the expand button leading (it hides the list), and the project's add button top right
  // (STYLE-GUIDE rules 19 and 20). On iPhone, and over the iPad's board, neither shows. With no project to open, the
  // panel keeps New Project top right.
  const board = $derived(app.segment === 'issues' && layoutOf(current()) === 'columns');
  const shows = $derived(!app.compact && !board);
  const ready = $derived(app.loaded && !app.failed && !!current());
</script>

{#if shows && ready}
  <AddButton />
  <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
    aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
{:else if shows}
  <nc-bar-item system-item="add" aria-label="New Project" disabled={!app.loaded || app.failed || undefined} onclick={() => (app.newProject = true)}></nc-bar-item>
{/if}
