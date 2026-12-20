<script>
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import NoteRow from '../molecules/NoteRow.svelte';

  let { groups, wide, selected, deleted, folderName, formatTime, onChoose, onMenu } = $props();
  let swipe = null;

  function menu(event, id) {
    if (deleted) return;
    event.preventDefault();
    onMenu(id);
  }
  function swipeStart(event, id) {
    if (event.pointerType === 'touch') swipe = { pointer: event.pointerId, id, x: event.clientX, y: event.clientY };
  }
  function swipeEnd(event) {
    if (swipe?.pointer !== event.pointerId) return;
    const start = swipe;
    swipe = null;
    if (start.x - event.clientX > 48 && Math.abs(start.y - event.clientY) < 28 && !deleted) onMenu(start.id);
  }
</script>

{#each groups as group (group.heading)}
  <section data-testid="note-group" aria-label={group.heading}>
    <BlockTitle role="heading" aria-level="2">{group.heading}</BlockTitle>
    <List mediaList strong inset dividers class="notes-rows">
      {#each group.notes as note (note.id)}
        {@const time = formatTime(note.edited)}
        {@const folder = folderName?.(note.folder) ?? ''}
        <NoteRow {note} {time} {folder} wide={wide} selected={note.id === selected}
          onchoose={onChoose} onmenu={menu} onstart={swipeStart} onend={swipeEnd}
          oncancel={() => { swipe = null; }} />
      {/each}
    </List>
  </section>
{/each}
