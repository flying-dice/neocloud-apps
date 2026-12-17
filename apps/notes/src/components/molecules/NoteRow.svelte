<script>
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { rowLink } from '../../elements.js';
  import NoteTime from '../atoms/NoteTime.svelte';

  let { note, time, folder = '', wide, selected, onchoose, onmenu, onstart, onend, oncancel } = $props();
  const label = $derived([note.title, time, note.preview, folder && 'in ' + folder, note.pinned && 'pinned']
    .filter(Boolean).join(', '));
</script>

<ListItem link noChevron class={selected ? 'notes-row-current' : ''} onClick={() => onchoose(note.id)}
  oncontextmenu={event => onmenu?.(event, note.id)} onpointerdown={event => onstart?.(event, note.id)}
  onpointerup={onend} onpointercancel={oncancel}
  {@attach rowLink({ 'aria-label': label, 'aria-current': selected ? 'true' : 'false',
    'data-testid': 'notes-note-' + note.id, tabindex: 0 })}>
  {#snippet title()}
    {note.title}{#if note.pinned}<Icon aria-hidden="true" f7="pin_fill" class="notes-pin" />{/if}
  {/snippet}
  {#snippet subtitle()}
    {#if !wide}<NoteTime {time} {wide} noteId={note.id} />{/if}{note.preview}
  {/snippet}
  {#snippet text()}
    <span class="notes-footnote">
      {#if wide}<NoteTime {time} {wide} noteId={note.id} />{/if}
      {#if folder}<Icon aria-hidden="true" f7="folder" class="notes-footnote-glyph" /><span>{folder}</span>{/if}
    </span>
  {/snippet}
</ListItem>
