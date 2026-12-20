<script lang="ts">
  import { NCContextMenuConfiguration, action, menu } from '@neocloud/kit';
  import TodoRow from './TodoRow.svelte';
  import Unavailable from './Unavailable.svelte';
  import { colourVar } from './colour.ts';
  import {
    app, askDeleteList, canAdd, canDeleteLists, deleteTodo, draftRefused, endAdding, finishAdding, listInfo, newList, openTodoById,
    retryLoad, setFlag, shownPlace, shownTodos, startAdding, submitDraft, toggleDone,
  } from './store.svelte.ts';
  import { isSmart, placeColour, placeTitle, titleColour, todoById } from './todos.ts';

  // One list or gathering (story 001), as iOS 18 Reminders shows a list, in the house style: a checklist on white,
  // edge to edge (STYLE-GUIDE rule 10), the bar ending cleanly over it (rule 2), its title in the place's colour.
  // Adding is in place: a new row at the foot with its field focused; Return adds it and starts the next, Done ends.
  const place = $derived(shownPlace());
  const title = $derived(placeTitle(app.board, place));
  const todos = $derived(app.phase === 'ready' ? shownTodos() : []);
  const ownList = $derived(isSmart(place) ? null : place);
  const adding = $derived(app.adding && canAdd());

  /** The new row's field: focused as it appears (rule 16), following the draft, Return adding the next. */
  function draftField(field: HTMLElement & { text?: string; focus(): void }) {
    const changed = (event: Event) => (app.draft = (event as CustomEvent<{ text?: string }>).detail?.text ?? field.text ?? '');
    const returned = () => { submitDraft(); requestAnimationFrame(() => field.focus()); };
    const keys = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); finishAdding(); } };
    field.addEventListener('editingChanged', changed);
    field.addEventListener('primaryActionTriggered', returned);
    field.addEventListener('keydown', keys);
    requestAnimationFrame(() => field.focus());
    $effect(() => { if (field.text !== app.draft) field.text = app.draft; });
    return () => {
      field.removeEventListener('editingChanged', changed);
      field.removeEventListener('primaryActionTriggered', returned);
      field.removeEventListener('keydown', keys);
    };
  }

  /** A long press on a todo: Reminders' row menu, for what this app does. */
  function rowMenus(list: HTMLElement & { contextMenuProvider?: unknown }) {
    list.contextMenuProvider = (cell: HTMLElement) => {
      const todo = todoById(app.board, Number(cell.dataset.id));
      if (!todo) return null;
      const done = todo.completed !== null;
      return new NCContextMenuConfiguration({ actionProvider: () => menu({ children: [
        action({ title: done ? 'Restore' : 'Mark as Completed', image: done ? 'circle' : 'checkmark.circle', handler: () => toggleDone(todo.id) }),
        ...(done ? [] : [action({ title: todo.flagged ? 'Unflag' : 'Flag', image: 'flag', handler: () => setFlag(todo.id, !todo.flagged) })]),
        action({ title: 'Delete', image: 'trash', attributes: ['destructive'], handler: () => deleteTodo(todo.id) }),
      ] }) });
    };
  }
</script>

<nc-screen title={title} ground="plain" data-screen="list" data-testid="list">
  <!-- The list's colour tints its title and its add button, not the back button (style guide, Lists). -->
  <span slot="title-view" class="title" style:color={colourVar(titleColour(app.board, place))}>{title}</span>
  {#if adding && app.compact}
    <!-- Off while the title is refused, so what was typed is never lost (story 002). -->
    <nc-bar-item system-item="done" prominent data-testid="done" disabled={draftRefused() || undefined} onclick={finishAdding}></nc-bar-item>
  {:else}
    {#if app.compact && canAdd()}
      <!-- The primary action, outermost (rule 4); on iPad it is top right of the todo's panel (rule 20). -->
      <nc-bar-item system-item="add" aria-label="New Todo" data-testid="new-todo" tint-color={placeColour(app.board, place)} onclick={startAdding}></nc-bar-item>
    {/if}
    {#if ownList !== null}
      <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
        <nc-action title="Show List Info" symbol="info.circle" onselect={() => listInfo(ownList)}></nc-action>
        {#if canDeleteLists()}
          <nc-action inline><nc-action title="Delete List" symbol="trash" destructive onselect={() => askDeleteList(ownList)}></nc-action></nc-action>
        {/if}
      </nc-bar-item>
    {/if}
  {/if}

  {#if app.phase === 'failed'}
    <!-- Story 009: as Chats' and Assistants' "… Didn't Load". -->
    <Unavailable image="exclamationmark.triangle" text="Todos Didn’t Load" secondary="The node didn’t answer. Check your connection, then try again."
      button="Try Again" onbutton={retryLoad} />
  {:else if app.phase === 'ready' && !app.board.lists.length}
    <Unavailable image="list.bullet" text="No Lists" secondary="Add a list to keep todos in." button="Add List" onbutton={newList} />
  {:else if app.phase === 'ready' && !todos.length && !adding}
    {#if place === 'completed'}
      <Unavailable image="checkmark.circle" text="No Completed Todos" secondary="Nothing has been completed yet." />
    {:else}
      <Unavailable image="checkmark.circle" text="No Todos" secondary="Tap + to add a todo." />
    {/if}
  {:else if app.phase === 'ready'}
    <nc-list class="checklist" appearance="plain" {@attach rowMenus}>
      <nc-section>
        {#each todos as todo (todo.id)}
          <TodoRow {todo} showList={isSmart(place)} onopen={() => openTodoById(todo.id)} />
        {/each}
        {#if adding}
          <!-- The todo being added: an empty circle and its title field (rule 16). -->
          <nc-row selectable="false" data-testid="new-row">
            <span class="new" data-separator="checklist">
              <span class="circle"><nc-image-view image="circle" point-size="22" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view></span>
              <span class="field">
                <nc-text-field border-style="none" placeholder="New Todo" return-key-type="next" tint-color={placeColour(app.board, place)}
                  data-testid="new-todo-field" {@attach draftField} onblur={() => { if (!app.draft.trim()) endAdding(); }}></nc-text-field>
                {#if draftRefused()}
                  <!-- Story 002 (decision 010): one sentence under the title, in red, inside the row. -->
                  <span class="refused" role="alert">A title can have at most 500 characters.</span>
                {/if}
              </span>
            </span>
          </nc-row>
        {/if}
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  .title { font: var(--nc-font-headline); letter-spacing: var(--nc-tracking-headline); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .new { display: flex; align-items: flex-start; gap: 4px; width: 100%; min-width: 0; }
  .circle { flex: none; display: grid; place-items: center; width: 44px; height: 44px; margin-inline-start: -9px; }
  .field { flex: 1; min-width: 0; display: grid; row-gap: 2px; padding-block: 11px; }
  .field nc-text-field { width: 100%; min-height: 22px; }
  .refused { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-system-red); }
</style>
