<script>
  import List from 'framework7-svelte/components/list.svelte';
  import TodoRow from '../src/components/molecules/TodoRow.svelte';
  import CompletionCheck from '../src/components/atoms/CompletionCheck.svelte';

  let { single = false, completed = false, pending = false, overdue = false, due = '', listName } = $props();
  let reversed = $state(false);
  let selected = $state(null);
  const todo = $derived({ id: 17, title: 'Call the dentist', completed: completed !== reversed, flagged: true });
  function ontoggle(item) {
    if (item.id === todo.id) reversed = !reversed;
  }
</script>

{#if single}
  <div class="check"><CompletionCheck {todo} {pending} {ontoggle} /></div>
{:else}
  <List mediaList dividers class="td-todos">
    <TodoRow {todo} {listName} {due} overdue={!todo.completed && overdue} {pending} {ontoggle}
      selected={selected === todo.id} onopen={id => { selected = id; }} />
  </List>
{/if}

<style>
  .check { position: relative; height: 64px; }
</style>
