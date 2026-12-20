<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';

  let { todo, pending, ontoggle } = $props();

  // Framework7 styles the pending state. Block native keyboard activation as well.
  const disable = pending => button => { button.disabled = Boolean(pending); };
</script>

<Button type="button" class="td-check" role="checkbox" aria-checked={String(!!todo.completed)}
  aria-label={(todo.completed ? 'Restore ' : 'Complete ') + todo.title} disabled={pending} {@attach disable(pending)}
  data-testid={'todos-completion-' + todo.id} onclick={() => ontoggle(todo)}>
  <Icon f7={todo.completed ? 'checkmark_circle_fill' : 'circle'} aria-hidden="true"
    data-testid={'todos-completion-mark-' + todo.id} />
</Button>
