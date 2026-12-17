<script>
  import NoteGroups from '../src/components/organisms/NoteGroups.svelte';

  let { onMenu, ...props } = $props();
  let menu = $state(null);
  function openMenu(id) {
    menu = id;
    onMenu(id);
  }
</script>

<div class="notes-list-view">
  <NoteGroups {...props} onMenu={openMenu} />
  {#if menu}<output data-testid="group-menu-target">{menu}</output>{/if}
</div>
