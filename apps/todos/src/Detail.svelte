<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListButton from 'framework7-svelte/components/list-button.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import EmptyState from './EmptyState.svelte';
  import SaveFailure from './SaveFailure.svelte';
  import { field, fieldEvents, itemLink, linkClick } from './attachments.js';
  import { labelFor, validation } from './board.js';
  import { app, currentTodo, deleteTodo, draftOf, goBack, leaveTitle, listFor, showDue, stage } from './todos.svelte.js';

  let todo = $derived(currentTodo());
  let data = $derived(todo && draftOf(todo));
  let errors = $derived(data ? validation(data) : { title: '', notes: '' });
  let overdue = $derived(!!todo && !todo.completed && !!data.due && data.due < app.day);
</script>

{#snippet back()}
  <Link class="td-bar-icon td-label-tint" role="button" aria-label="Back" id="todos-detail-back" data-testid="todos-detail-back" onclick={goBack}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}<h2 id="detail-title" class="td-bar-title" tabindex="-1">Todo</h2>{/snippet}

<!-- The selected todo: its title, notes, due day, flag and list in grouped islands, and Delete Todo. Every edit is saved
     at once (decision 004). -->
<aside class="td-pane td-detail" aria-label="Todo detail" data-testid="todos-detail"
  inert={(app.compact && app.pane !== 'detail') || (!app.wide && app.pane === 'lists')}>
  <Page pageContent={false}>
    <Navbar outline={false} class="nc-centered" left={app.compact ? back : undefined} title={heading} />
    <PageContent>
      {#if app.compact && app.pane === 'detail' && app.failure && app.received}
        <SaveFailure />
      {/if}
      {#if !todo}
        <EmptyState glyph="list_bullet_below_rectangle" title="Select a Todo" message="Choose a todo to see its details." />
      {:else}
        {#key todo.id}
          <section aria-label="Title">
            <List strong inset dividers class="td-title-island">
              <ListInput type="textarea" resizable value={data.title} placeholder="Title"
                {@attach field({ 'aria-label': 'Title', rows: 1, 'aria-invalid': String(!!(errors.title || app.titleBlank)),
                  'aria-describedby': errors.title || app.titleBlank ? 'title-error' : null, 'data-testid': 'todos-title' })}
                {@attach fieldEvents({ input: event => stage('title', event.currentTarget.value),
                  focus: () => { app.titleBlank = false; }, blur: event => leaveTitle(event.currentTarget.value) })} />
            </List>
            {#if errors.title || app.titleBlank}
              <BlockFooter id="title-error" class="td-error" role="alert">{errors.title || 'A todo needs a title.'}</BlockFooter>
            {/if}
          </section>
          <section aria-labelledby="notes-title">
            <BlockTitle class="td-section-title"><h3 id="notes-title" class="td-heading">Notes</h3></BlockTitle>
            <List strong inset dividers class="td-notes">
              <ListInput type="textarea" resizable value={data.notes}
                {@attach field({ 'aria-label': 'Notes', rows: 3, 'aria-describedby': errors.notes ? 'notes-error' : null,
                  'data-testid': 'todos-notes' })}
                {@attach fieldEvents({ input: event => stage('notes', event.currentTarget.value) })} />
            </List>
            {#if errors.notes}<BlockFooter id="notes-error" class="td-error" role="alert">{errors.notes}</BlockFooter>{/if}
          </section>
          <section aria-label="Due, flag and list">
            <List strong inset dividers class="td-fields">
              <ListItem link="#" title="Due" noChevron class="td-due-row" {@attach linkClick(showDue)}
                {@attach itemLink({ id: 'todos-edit-due', role: 'button', 'aria-label': 'Due, ' + (overdue ? 'overdue ' : '') + labelFor(data.due),
                  'aria-haspopup': 'dialog', 'data-testid': 'todos-edit-due' })}>
                {#snippet after()}<span class:td-overdue={overdue}>{labelFor(data.due)}</span>{/snippet}
              </ListItem>
              <ListItem title="Flagged">
                {#snippet after()}
                  <Toggle class="td-toggle" checked={!!data.flagged} onToggleChange={checked => stage('flagged', checked)}
                    {@attach field({ role: 'switch', 'aria-label': 'Flagged', 'data-testid': 'todos-flagged' })} />
                {/snippet}
              </ListItem>
              <ListItem title="List" after={listFor(data.list)?.name ?? ''} />
            </List>
          </section>
          <section aria-label="Delete">
            <List strong inset dividers>
              <ListButton class={app.deleting ? 'td-danger td-busy' : 'td-danger'} {@attach linkClick(deleteTodo)}
                {@attach itemLink({ role: 'button', 'aria-label': 'Delete Todo', 'aria-disabled': app.deleting ? 'true' : null,
                  'data-testid': 'todos-delete' })}>Delete Todo</ListButton>
            </List>
          </section>
        {/key}
      {/if}
    </PageContent>
  </Page>
</aside>
