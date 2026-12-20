<script lang="ts">
  import { app, current, newPage } from './store.svelte.ts';
  import { paletteOf } from './model.ts';

  // The open project's primary action: a new issue (typed in place at the end of To Do) or a new page (opened ready to
  // write), in the project's colour, wherever it sits: the project's bar (iPhone, the iPad board) or the item panel's
  // (iPad, STYLE-GUIDE rule 20).
  const project = $derived(current());
  const pages = $derived(app.segment === 'pages');
</script>

{#if project}
  <nc-bar-item system-item="add" aria-label={pages ? 'New Page' : 'New Issue'} data-testid="add" tint-color={paletteOf(project).colour}
    onclick={() => { if (pages) newPage(); else { app.adding = true; app.item = null; app.path = []; } }}></nc-bar-item>
{/if}
