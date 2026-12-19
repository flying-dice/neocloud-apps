// The Notes blueprint (@neocloud/shell/demo/notes.js) as one lit-html template: any state of it renders the screens that
// state has open. The interactive story keeps a state and renders on every change; the static patterns render one state.
import { html, nothing } from 'lit';
import * as notes from '@neocloud/shell/demo/notes.js';

export { notes };

/** The screens for `state`, as the four demo apps render them. `set(next)` takes the next state. */
export function notesApp(state, set = () => {}) {
  const note = notes.openNote(state);
  const compose = html`<nc-bar-item system-item="compose" aria-label="New Note" @click=${() => set(notes.compose(state))}></nc-bar-item>`;
  return html`
    <nc-stack @pop=${(event) => set(notes.poppedTo(state, event.detail.screen?.dataset.screen))}>
      <nc-screen title="Folders" data-screen="folders">
        ${compose}
        <nc-list>
          ${notes.folders(state).map((group) => html`
            <nc-section header=${group.section}>
              ${group.items.map((folder) => html`
                <nc-row text=${folder.title} symbol=${folder.symbol} value=${String(folder.count)} accessory="chevron"
                  ?current=${state.folder === folder.id} @select=${() => set(notes.openFolder(state, folder.id))}></nc-row>`)}
            </nc-section>`)}
        </nc-list>
      </nc-screen>

      ${state.folder ? html`
        <nc-screen title=${notes.folderTitle(state.folder)} data-screen="notes">
          ${compose}
          <nc-bar-item image="ellipsis.circle" aria-label="More">
            <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single subtitle=${state.sort === 'title' ? 'Title' : 'Date Edited'}>
              <nc-action title="Date Edited" ?checked=${state.sort === 'edited'} @select=${() => set(notes.setSort(state, 'edited'))}></nc-action>
              <nc-action title="Title" ?checked=${state.sort === 'title'} @select=${() => set(notes.setSort(state, 'title'))}></nc-action>
            </nc-action>
          </nc-bar-item>
          <nc-search placeholder="Search" .text=${state.query} @search=${(event) => set(notes.search(state, event.detail.text))}></nc-search>
          ${notes.noteSections(state).length ? html`
            <nc-list>
              ${notes.noteSections(state).map((group) => html`
                <nc-section header=${group.section}>
                  ${group.notes.map((item) => html`
                    <nc-row text=${notes.row(item).text} subtitle=${notes.row(item).subtitle} ?current=${state.note === item.id}
                      @select=${() => set(notes.open(state, item.id))}></nc-row>`)}
                </nc-section>`)}
            </nc-list>` : html`
            <nc-content-unavailable-view image=${state.query ? 'magnifyingglass' : 'note.text'}
              text=${state.query ? `No Results for “${state.query}”` : 'No Notes'}
              secondary-text=${state.query ? 'Check the spelling or try a new search.' : 'Tap the compose button to write one.'}></nc-content-unavailable-view>`}
        </nc-screen>` : nothing}

      ${note ? html`
        <nc-screen title="" ground="plain" data-screen="note">
          ${compose}
          <nc-bar-item image="ellipsis.circle" aria-label="More">
            <nc-action title=${note.pinned ? 'Unpin Note' : 'Pin Note'} symbol="pin" @select=${() => set(notes.togglePin(state, note.id))}></nc-action>
            <nc-action inline>
              <nc-action title="Delete" symbol="trash" destructive @select=${() => set(notes.remove(state, note.id))}></nc-action>
            </nc-action>
          </nc-bar-item>
          <nc-content>
            <p class="nc-meta center">${notes.editedAt(note)}</p>
            <textarea aria-label="Note" placeholder="Start typing" .value=${note.text} ?autofocus=${!note.text}
              @input=${(event) => set(notes.edit(state, note.id, event.target.value))}></textarea>
          </nc-content>
        </nc-screen>` : nothing}
    </nc-stack>`;
}

/** A state of the blueprint: the initial one, with `changes` applied in order (each a notes.js function and its args). */
export function stateAfter(...changes) {
  return changes.reduce((state, [change, ...args]) => change(state, ...args), notes.initialState());
}
