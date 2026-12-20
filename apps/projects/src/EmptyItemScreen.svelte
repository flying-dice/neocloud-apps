<script lang="ts">
  import { app, current } from './store.svelte.ts';
  import ItemBar from './ItemBar.svelte';
  import Unavailable from './Unavailable.svelte';

  // iPad's item panel with nothing open: what to do, or, with no project to open, blank (the list column says why).
  const pages = $derived(app.segment === 'pages');
  const ready = $derived(app.loaded && !app.failed && !!current());
</script>

<nc-screen title="" ground="plain" data-screen="item-none">
  <ItemBar />
  {#if ready}
    <Unavailable image={pages ? 'doc.text' : 'checkmark.square'} text={pages ? 'No Page Open' : 'No Issue Open'}
      secondary={pages ? 'Choose a page from the list.' : 'Choose an issue from the list.'} />
  {/if}
</nc-screen>
