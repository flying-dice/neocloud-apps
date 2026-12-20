<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Toolbar from 'framework7-svelte/components/toolbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Input from 'framework7-svelte/components/input.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import EmptyState from './EmptyState.svelte';
  import SaveFailure from './SaveFailure.svelte';
  import { field } from './attachments.js';
  import TodoList from './components/organisms/TodoList.svelte';
  import { collectionTitle } from './collection.js';
  import { isSmart } from './board.js';
  import {
    addTodo, app, canCompose, canDeleteList, clearUndo, listActions, listFor, load, newList, openTodo, rows, showLists,
    title, toggle, undoDelete,
  } from './todos.svelte.js';

  let todos = $derived(rows());
  let showList = $derived(isSmart(app.scope));
  let addDisabled = $derived(app.capturing || !app.composer.trim());
</script>

{#snippet toggleLists()}
  <Link class={app.compact ? 'td-bar-icon td-label-tint' : 'td-bar-icon'} role="button" id="lists-control" aria-label="Lists" aria-controls="todos-lists"
    aria-expanded={String(app.pane === 'lists')} data-testid="todos-show-lists" onclick={showLists}>
    <Icon f7={app.compact ? 'chevron_left' : 'sidebar_left'} aria-hidden="true" />
  </Link>
{/snippet}
{#snippet more()}
  <Link class="td-bar-icon" role="button" aria-label="List actions" aria-haspopup="menu" id="todos-list-actions"
    data-testid="todos-list-actions" onclick={event => listActions(event.currentTarget)}>
    <Icon f7="ellipsis_circle" aria-hidden="true" />
  </Link>
{/snippet}
<!-- Framework7 fades the two labels. Only the heading names the collection to VoiceOver. -->
{#snippet collapsed()}<span aria-hidden="true">{title()}</span>{/snippet}
{#snippet heading()}<h1 id="board-title" class="td-large-title" tabindex="-1">{title()}</h1>{/snippet}

<!-- The current list: its large title, then its todos as rows, each with its completion control at the leading edge; the
     composer at the foot (decision 006). Below 900 the bar's leading item shows Lists. -->
<section class="td-pane td-board" aria-labelledby="board-title" data-testid="todos-list"
  inert={app.compact ? app.pane !== 'board' : !app.wide && app.pane === 'lists'}>
  <Page class="nc-collection" pageContent={false} withNavbarLarge>
    <Navbar outline={false} large title={app.compact ? collapsed : undefined} titleLarge={heading}
      {@attach app.compact ? collectionTitle : undefined} left={app.wide ? undefined : toggleLists}
      right={canDeleteList() ? more : undefined} />
    {#if !app.wide && app.received && !app.board.lists.length}
      <CollectionToolbar>
        <Link iconOnly role="button" aria-label="New List" data-testid="todos-first-list" onclick={newList}>
          <Icon f7="plus" aria-hidden="true" />
        </Link>
      </CollectionToolbar>
    {/if}
    <PageContent>
      {#if app.failure && app.received}
        <SaveFailure />
      {/if}
      {#if !app.received}
        {#if app.failure}
          <EmptyState glyph="exclamationmark_triangle" title="Todos Didn’t Load" message="The board couldn’t be reached." role="alert"
            onAction={() => load()} actionLabel="Try Again" />
        {:else}
          <TodoList compact={app.compact} loading {showList} />
        {/if}
      {:else if todos.length}
        <TodoList compact={app.compact} {todos} {showList} {listFor} day={app.day} selected={app.selected} pending={app.toggling}
          labelledBy="board-title" onopen={openTodo} ontoggle={toggle} />
      {:else if !app.board.lists.length}
        <EmptyState glyph="list_bullet" title="No Lists" message="Add a list to keep todos in." />
      {:else}
        <EmptyState glyph="checkmark_square" title="No Todos"
          message={app.scope === 'completed' ? 'Nothing has been completed yet.' : 'Type one below.'} />
      {/if}
    </PageContent>
    <!-- After the rows, so focus and reading order match the screen: title, Retry, rows, then the composer -->
    {#if app.undo || canCompose()}
      <footer class="td-composer">
        <div id="undo" class="td-undo" role="status">
          {#if app.undo}
            <span class="td-undo-text">Todo deleted</span>
            <Button type="button" small class="td-inline-button" onclick={undoDelete}>Undo Delete</Button>
            <Link class="td-bar-icon" role="button" aria-label="Dismiss" onclick={clearUndo}><Icon f7="xmark" aria-hidden="true" /></Link>
          {/if}
        </div>
        {#if canCompose()}
          <Toolbar bottom class="td-foot td-capture">
            <Input type="text" class="td-field" placeholder="New todo" value={app.composer}
              oninput={event => { app.composer = event.target.value; app.composerError = ''; }}
              onkeydown={event => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); void addTodo(); } }}
              {@attach field({ id: 'composer', 'aria-label': 'New todo', autocomplete: 'off', enterkeyhint: 'done',
                'aria-describedby': app.composerError ? 'composer-error' : null })} />
            <Link class="td-bar-icon" role="button" aria-label="Add todo" data-testid="todos-add"
              disabled={addDisabled} aria-disabled={String(addDisabled)}
              onclick={addTodo}>
              <Icon f7="plus" aria-hidden="true" />
            </Link>
          </Toolbar>
          {#if app.composerError}<p id="composer-error" class="td-error td-composer-error" role="alert">{app.composerError}</p>{/if}
        {/if}
      </footer>
    {/if}
  </Page>
</section>
