<script>
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import CompletionCheck from '../atoms/CompletionCheck.svelte';
  import { itemLink, linkClick } from '../../attachments.js';

  let { todo, listName, overdue, due, selected, pending, onopen, ontoggle } = $props();
  const label = $derived([todo.title, listName, overdue && 'Overdue', due, todo.flagged && 'flagged',
    todo.completed && 'completed'].filter(Boolean).join(', '));
</script>

<ListItem link="#" noChevron title={todo.title} subtitle={listName}
  class={todo.completed ? 'td-done' : ''} {selected} data-testid={'todos-row-' + todo.id}
  {@attach linkClick(() => onopen(todo.id))}
  {@attach itemLink({ id: 'todos-open-' + todo.id, role: 'button', 'aria-current': String(selected),
    'aria-label': label, 'data-testid': 'todos-open-' + todo.id })}>
  {#snippet root()}
    <CompletionCheck {todo} {pending} {ontoggle} />
  {/snippet}
  {#snippet media()}<span class="td-check-space"></span>{/snippet}
  {#snippet footer()}
    {#if due}
      <span class="td-due" class:td-overdue={overdue}>
        <Icon f7={overdue ? 'alarm' : 'calendar'} aria-hidden="true" /><span>{due}</span>
      </span>
    {/if}
  {/snippet}
  {#snippet after()}
    {#if todo.flagged}<Icon f7="flag_fill" class="td-flag" aria-hidden="true" />{/if}
  {/snippet}
</ListItem>
