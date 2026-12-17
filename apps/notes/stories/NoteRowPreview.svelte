<script>
  import List from 'framework7-svelte/components/list.svelte';
  import NoteRow from '../src/components/molecules/NoteRow.svelte';

  let { note, time, folder, wide } = $props();
  let selected = $state(null);
  let menu = $state(null);
  function openMenu(event, id) {
    event.preventDefault();
    menu = id;
  }
</script>

<div class="notes-list-view">
  <List mediaList strong inset dividers class="notes-rows">
    <NoteRow {note} {time} {folder} {wide} selected={selected === note.id}
      onchoose={id => { selected = id; }} onmenu={openMenu} />
  </List>
  {#if menu}<output data-testid="note-menu-target">{menu}</output>{/if}
</div>
