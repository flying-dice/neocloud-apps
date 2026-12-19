// The Notes demo in React: the shell's elements in JSX, the shared blueprint's state in useState. Screens are
// conditions: one appearing pushes it, one going pops it, and going back with the bar or a swipe pops by itself,
// which `pop` hands to the state.
import { useState } from 'react';
import * as notes from '@neocloud/shell/demo/notes.js';

export default function App() {
  const [state, setState] = useState(notes.initialState);
  const note = notes.openNote(state);
  const compose = <nc-bar-item system-item="compose" aria-label="New Note" onClick={() => setState(notes.compose)} />;

  return (
    <nc-app>
      <nc-stack onpop={(event) => setState((s) => notes.poppedTo(s, event.detail.screen?.dataset.screen))}>
        <nc-screen title="Folders" data-screen="folders">
          {compose}
          <nc-list>
            {notes.folders(state).map((group) => (
              <nc-section key={group.section} header={group.section}>
                {group.items.map((folder) => (
                  <nc-row key={folder.id} text={folder.title} symbol={folder.symbol} value={String(folder.count)} accessory="chevron"
                    current={state.folder === folder.id} onselect={() => setState((s) => notes.openFolder(s, folder.id))} />
                ))}
              </nc-section>
            ))}
          </nc-list>
        </nc-screen>

        {state.folder && (
          <nc-screen title={notes.folderTitle(state.folder)} data-screen="notes">
            {compose}
            <nc-bar-item image="ellipsis.circle" aria-label="More">
              <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single="" subtitle={state.sort === 'title' ? 'Title' : 'Date Edited'}>
                <nc-action title="Date Edited" checked={state.sort === 'edited' || undefined} onselect={() => setState((s) => notes.setSort(s, 'edited'))} />
                <nc-action title="Title" checked={state.sort === 'title' || undefined} onselect={() => setState((s) => notes.setSort(s, 'title'))} />
              </nc-action>
            </nc-bar-item>
            <nc-search placeholder="Search" onsearch={(event) => setState((s) => notes.search(s, event.detail.text))} />
            <nc-list>
              {notes.noteSections(state).map((group) => (
                <nc-section key={group.section} header={group.section}>
                  {group.notes.map((item) => (
                    <nc-row key={item.id} {...notes.row(item)} current={state.note === item.id} onselect={() => setState((s) => notes.open(s, item.id))} />
                  ))}
                </nc-section>
              ))}
            </nc-list>
          </nc-screen>
        )}

        {note && (
          <nc-screen title="" ground="plain" data-screen="note">
            {compose}
            <nc-bar-item image="ellipsis.circle" aria-label="More">
              <nc-action title={note.pinned ? 'Unpin Note' : 'Pin Note'} symbol="pin" onselect={() => setState((s) => notes.togglePin(s, note.id))} />
              <nc-action inline="">
                <nc-action title="Delete" symbol="trash" destructive="" onselect={() => setState((s) => notes.remove(s, note.id))} />
              </nc-action>
            </nc-bar-item>
            <nc-content>
              <p className="nc-meta center">{notes.editedAt(note)}</p>
              {/* A new note opens ready to type: its screen focuses [autofocus] as it comes on top. (React's autoFocus
                  focuses on mount instead, while the screen is still hidden, and sets no attribute.) */}
              <textarea aria-label="Note" placeholder="Start typing" value={note.text}
                ref={(element) => { if (element) element.autofocus = !note.text; }}
                onChange={(event) => setState((s) => notes.edit(s, note.id, event.target.value))} />
            </nc-content>
          </nc-screen>
        )}
      </nc-stack>
    </nc-app>
  );
}
