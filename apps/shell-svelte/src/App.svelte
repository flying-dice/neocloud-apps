<script>
  // The Notes demo in Svelte: the shell's elements in markup, the shared blueprint's state in $state. Screens are
  // {#if} blocks: one appearing pushes it, one going pops it, and going back with the bar or a swipe pops by itself,
  // which `pop` hands to the state.
  import * as notes from '@neocloud/shell/demo/notes.js';

  let state = $state(notes.initialState());
  const set = (next) => { state = next; };
  const note = $derived(notes.openNote(state));
</script>

{#snippet compose()}
  <nc-bar-item system-item="compose" aria-label="New Note" onclick={() => set(notes.compose(state))}></nc-bar-item>
{/snippet}

<nc-app>
  <nc-stack onpop={(event) => set(notes.poppedTo(state, event.detail.screen?.dataset.screen))}>
    <nc-screen title="Folders" data-screen="folders">
      {@render compose()}
      <nc-list>
        {#each notes.folders(state) as group (group.section)}
          <nc-section header={group.section}>
            {#each group.items as folder (folder.id)}
              <nc-row text={folder.title} symbol={folder.symbol} value={String(folder.count)} accessory="chevron"
                current={state.folder === folder.id} onselect={() => set(notes.openFolder(state, folder.id))}></nc-row>
            {/each}
          </nc-section>
        {/each}
      </nc-list>
    </nc-screen>

    {#if state.folder}
      <nc-screen title={notes.folderTitle(state.folder)} data-screen="notes">
        {@render compose()}
        <nc-bar-item image="ellipsis.circle" aria-label="More">
          <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single subtitle={state.sort === 'title' ? 'Title' : 'Date Edited'}>
            <nc-action title="Date Edited" checked={state.sort === 'edited' || undefined} onselect={() => set(notes.setSort(state, 'edited'))}></nc-action>
            <nc-action title="Title" checked={state.sort === 'title' || undefined} onselect={() => set(notes.setSort(state, 'title'))}></nc-action>
          </nc-action>
        </nc-bar-item>
        <nc-search placeholder="Search" onsearch={(event) => set(notes.search(state, event.detail.text))}></nc-search>
        <nc-list>
          {#each notes.noteSections(state) as group (group.section)}
            <nc-section header={group.section}>
              {#each group.notes as item (item.id)}
                <nc-row {...notes.row(item)} current={state.note === item.id} onselect={() => set(notes.open(state, item.id))}></nc-row>
              {/each}
            </nc-section>
          {/each}
        </nc-list>
      </nc-screen>
    {/if}

    {#if note}
      <nc-screen title="" ground="plain" data-screen="note">
        {@render compose()}
        <nc-bar-item image="ellipsis.circle" aria-label="More">
          <nc-action title={note.pinned ? 'Unpin Note' : 'Pin Note'} symbol="pin" onselect={() => set(notes.togglePin(state, note.id))}></nc-action>
          <nc-action inline>
            <nc-action title="Delete" symbol="trash" destructive onselect={() => set(notes.remove(state, note.id))}></nc-action>
          </nc-action>
        </nc-bar-item>
        <nc-content>
          <p class="nc-meta center">{notes.editedAt(note)}</p>
          <!-- A new note opens ready to type: its screen focuses [autofocus] as it comes on top. -->
          <!-- svelte-ignore a11y_autofocus -->
          <textarea aria-label="Note" placeholder="Start typing" value={note.text} autofocus={!note.text}
            oninput={(event) => set(notes.edit(state, note.id, event.currentTarget.value))}></textarea>
        </nc-content>
      </nc-screen>
    {/if}
  </nc-stack>
</nc-app>
