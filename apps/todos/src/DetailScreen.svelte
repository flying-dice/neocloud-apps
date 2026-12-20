<script lang="ts">
  import TodoForm from './TodoForm.svelte';
  import type { Todo } from './todos.ts';

  // A phone's todo: its details pushed over the list (decision 008), back to the list.
  let { todo }: { todo: Todo } = $props();
</script>

<nc-screen title="Details" data-screen="todo" data-testid="todo">
  <TodoForm {todo} />
</nc-screen>
