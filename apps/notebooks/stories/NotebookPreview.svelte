<script>
  import List from 'framework7-svelte/components/list.svelte';
  import NotebookEntry from '../src/components/molecules/NotebookEntry.svelte';

  let { note, excerpt, tags, time } = $props();
  let selected = $state(null);

  // Stand in for the workspace's delegated navigation without loading any notes.
  function navigation(root) {
    function select(event) {
      const row = event.target.closest('[data-action="note"]');
      if (!row) return;
      event.preventDefault();
      selected = row.dataset.id;
    }
    root.addEventListener('click', select);
    return () => root.removeEventListener('click', select);
  }
</script>

<List mediaList menuList noChevron class="nb-notes" {@attach navigation}>
  <NotebookEntry {note} {excerpt} {tags} {time} selected={selected === String(note.id)} />
</List>
