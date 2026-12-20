<script lang="ts">
  import { app, deleteTodo, setFlag, toggleDone } from './store.svelte.ts';
  import { placeColour, secondLine, type Todo } from './todos.ts';

  // A todo as a checklist row, as iOS 18 Reminders lists one: the circle that ticks it off (or, in Completed, brings it
  // back; 44 pt square, story 003), its title over a grey line (its day, red once passed; its list in a gathering; the
  // start of its notes; STYLE-GUIDE rule 11) and its flag. Swipe left: Delete (a full swipe, asking nothing; decision
  // 005) and Flag, as Reminders. The rest of the row opens the todo.
  let { todo, showList, searchResult = false, onopen }: { todo: Todo; showList: boolean; searchResult?: boolean; onopen: () => void } = $props();
  const done = $derived(todo.completed !== null);
  const parts = $derived(secondLine(app.board, todo, showList, app.now));
  const flagged = $derived(todo.flagged && !done);
  // A search result reads as one button, as the prototype's (title, its line, Flagged).
  const label = $derived(searchResult ? [todo.title, parts.map(part => part.text).join(' · '), flagged ? 'Flagged' : ''].filter(Boolean).join(', ') : undefined);
</script>

<nc-row data-testid={'todo-' + todo.id} data-id={todo.id} aria-label={label} current={(!app.compact && !searchResult && app.todo === todo.id) || undefined}
  onselect={onopen}>
  <span class="todo" data-separator="checklist">
    <!-- data-action: the circle acts alone, and doesn't open the row (the kit's cell leaves such controls be). -->
    <button class="circle" data-action data-testid={'complete-' + todo.id} aria-label={`${done ? 'Restore' : 'Complete'} ${todo.title}`}
      onclick={(event) => { event.stopPropagation(); toggleDone(todo.id); }}>
      <nc-image-view image={done ? 'checkmark.circle.fill' : 'circle'} point-size="22"
        tint-color={done ? placeColour(app.board, todo.list) : 'secondaryLabel'} aria-hidden="true"></nc-image-view>
    </button>
    <span class="texts">
      <span class="title" class:done>{todo.title}</span>
      {#if parts.length}
        <span class="line">{#each parts as part, index}{#if index}{' · '}{/if}<span class:overdue={part.overdue}>{part.text}</span>{/each}</span>
      {/if}
    </span>
    {#if flagged}
      <nc-image-view class="flag" image="flag.fill" point-size="15" tint-color="systemOrange" role="img" aria-label="Flagged"></nc-image-view>
    {/if}
  </span>
  {#if !searchResult}
    <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => deleteTodo(todo.id)}></nc-action>
    {#if !done}
      <nc-action swipe="trailing" title={todo.flagged ? 'Unflag' : 'Flag'} symbol="flag.fill" color="systemOrange"
        onselect={() => setFlag(todo.id, !todo.flagged)}></nc-action>
    {/if}
  {/if}
</nc-row>

<style>
  /* Measured on the prototype: the circle's 44 pt square starts 5 pt before the row's 16 pt content inset (9 pt before the
     kit's 20 pt), the title 4 pt after it, 11 pt below the row's top; the grey line 2 pt under the title; the flag 15 pt
     down at the trailing edge. */
  .todo { display: flex; align-items: flex-start; gap: 4px; width: 100%; min-width: 0; }
  .circle { all: unset; flex: none; display: grid; place-items: center; width: 44px; height: 44px; margin-inline-start: -9px; cursor: default; }
  .circle:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: -4px; border-radius: 50%; }
  .texts { flex: 1; min-width: 0; display: grid; row-gap: 2px; padding-block: 11px; }
  .title { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); overflow: hidden;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow-wrap: anywhere; }
  .title.done { color: var(--nc-color-secondary-label); }
  .line { font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label);
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .overdue { color: var(--nc-color-system-red); }
  .flag { flex: none; margin-top: 15px; }
</style>
