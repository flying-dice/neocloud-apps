<script>
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { itemLink } from '../../attachments.js';
  import NoteTile from '../atoms/NoteTile.svelte';

  let { note, excerpt, tags, time, selected } = $props();
</script>

{#snippet bookmarked()}<Icon f7="bookmark_fill" size={14} class="nb-bookmark" role="img" aria-label="Bookmarked" />{/snippet}

<ListItem link="#" title={note.title} text={excerpt || undefined} {selected}
  footer={[time, ...tags.map(tag => '#' + tag)].join('  ·  ')}
  after={note.bookmarked ? bookmarked : undefined} data-action="note" data-id={note.id}
  {@attach itemLink({ 'data-testid': 'note-row', 'aria-current': String(selected) }, excerpt, note.bookmarked)}>
  {#snippet media()}
    <NoteTile title={note.title} tag={tags[0]} noteId={note.id} />
  {/snippet}
</ListItem>
