<script lang="ts">
  import TodoForm from './TodoForm.svelte';
  import Unavailable from './Unavailable.svelte';
  import { app, canAdd, draftRefused, finishAdding, openTodo, startAdding } from './store.svelte.ts';

  // The todo's panel on iPad (STYLE-GUIDE rules 19, 20): the open todo's details, or No Todo Open, with New Todo top
  // right whether a todo is open or not (Done there while adding in the list beside it), and the expand button at the
  // leading edge giving the todo the window, only while one is open (as Chats).
  const todo = $derived(openTodo());
</script>

<nc-screen title={todo ? 'Details' : ''} ground={todo ? 'grouped' : 'plain'} data-screen="todo" data-testid="todo">
  {#if app.adding && canAdd()}
    <nc-bar-item system-item="done" prominent data-testid="done" disabled={draftRefused() || undefined} onclick={finishAdding}></nc-bar-item>
  {:else}
    <nc-bar-item system-item="add" aria-label="New Todo" data-testid="new-todo" disabled={!canAdd() || undefined} onclick={startAdding}></nc-bar-item>
  {/if}
  {#if todo}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
    {#key todo.id}<TodoForm {todo} />{/key}
  {:else}
    <Unavailable image="checkmark.circle" text="No Todo Open"
      secondary={app.phase === 'ready' && !app.board.lists.length ? 'Add a list to keep todos in.' : 'Choose a todo from the list.'} />
  {/if}
</nc-screen>
