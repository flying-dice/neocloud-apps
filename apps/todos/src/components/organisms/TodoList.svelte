<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import TodoRow from '../molecules/TodoRow.svelte';
  import { labelFor } from '../../board.js';

  let { compact = false, loading = false, todos = [], showList, listFor, day, selected, pending = {}, labelledBy,
    label, onopen, ontoggle } = $props();
</script>

{#if loading}
  <!-- While the board is on its way: its todos as Framework7 skeletons in the real rows' boxes (the completion
       circle, the title, and the list and due day a smart list shows, or a list's due day) -->
  <div aria-busy="true" data-testid="todos-loading">
    <List mediaList inset={compact} strong={compact} dividers class="td-todos nc-records skeleton-text skeleton-effect-wave" aria-hidden="true">
      {#each [0, 1, 2] as index (index)}
        <ListItem title="Send the venue deposit" subtitle={showList ? 'Personal' : undefined} data-testid="todos-loading-row">
          {#snippet root()}<span class="td-check"><span class="skeleton-block td-skeleton-ring"></span></span>{/snippet}
          {#snippet media()}<span class="td-check-space"></span>{/snippet}
          {#snippet footer()}<span class="td-due"><span class="skeleton-block td-skeleton-glyph"></span><span>Tomorrow</span></span>{/snippet}
        </ListItem>
      {/each}
    </List>
  </div>
{:else}
  <List mediaList inset={compact} strong={compact} dividers class="td-todos nc-records" aria-labelledby={labelledBy} aria-label={label} data-testid="todo-rows">
    {#each todos as todo (todo.id)}
      {@const list = showList ? listFor(todo.list) : undefined}
      {@const overdue = !todo.completed && !!todo.due && todo.due < day}
      {@const due = todo.due ? labelFor(todo.due) : ''}
      <TodoRow {todo} {overdue} {due} listName={list?.name}
        selected={selected === todo.id} pending={!!pending[todo.id]} {onopen} {ontoggle} />
    {/each}
  </List>
{/if}
