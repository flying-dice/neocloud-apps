<script lang="ts">
  import { onMount } from 'svelte';
  import ListsScreen from './ListsScreen.svelte';
  import ListScreen from './ListScreen.svelte';
  import DetailScreen from './DetailScreen.svelte';
  import TodoPanel from './TodoPanel.svelte';
  import NewTodoSheet from './NewTodoSheet.svelte';
  import ListSheet from './ListSheet.svelte';
  import { app, closeTodo, deleteList, dismissRefusal, follow, load, openTodo, showOverview, undoDelete } from './store.svelte.ts';
  import { listById } from './todos.ts';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): Lists, the open list and the open todo, a shell stack in each of the
  // kit's split view's columns. At rest Lists is hidden; the list's sidebar button shows it, and the todo's expand
  // button hides the list. On a phone: one stack, Lists › a list › a todo, opening on Today with Lists one step back
  // (decision 003). Going back clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'lists') showOverview();
    if (shown === 'list') closeTodo();
  };
  const todo = $derived(openTodo());

  // Which arrangement the split view shows: one column (a phone, a narrow window) or the columns side by side. Only the
  // one showing is rendered, so each screen is on the page once. Expanded, the todo has the whole window.
  let split: (HTMLElement & { isCollapsed?: boolean; displayMode?: string }) | undefined = $state();
  function columns(element: HTMLElement & { isCollapsed?: boolean }) {
    split = element;
    const collapse = () => (app.compact = true);
    const expand = () => (app.compact = false);
    element.addEventListener('didCollapse', collapse);
    element.addEventListener('didExpand', expand);
    app.compact = !!element.isCollapsed;
    return () => { element.removeEventListener('didCollapse', collapse); element.removeEventListener('didExpand', expand); };
  }
  $effect(() => { if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  // Story 006 (decision 005): ⌘Z brings back the last deletion, as iOS 18's Undo; nothing passing on screen.
  const keys = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'z' && app.undo && !app.sheet && !app.alert) {
      const target = event.composedPath()[0] as HTMLElement | undefined;
      if (target && (target.localName === 'input' || target.localName === 'textarea' || target.isContentEditable)) return;
      event.preventDefault();
      undoDelete();
    }
  };

  onMount(() => {
    void load();
    return follow();
  });

  const deleting = $derived(app.alert?.kind === 'delete-list' ? listById(app.board, app.alert.id) : undefined);
</script>

<svelte:window onkeydown={keys} />

<nc-app data-testid="todos">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <ListsScreen />
        {#if app.place !== null}<ListScreen />{/if}
        {#if app.place !== null && todo}
          {#key todo.id}<DetailScreen {todo} />{/key}
        {/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><ListsScreen /></nc-stack>
      <nc-stack slot="supplementary"><ListScreen /></nc-stack>
      <nc-stack slot="secondary"><TodoPanel /></nc-stack>
    {/if}
  </nc-split-view-controller>

  {#if app.sheet?.kind === 'new-todo'}<NewTodoSheet />{/if}
  {#if app.sheet?.kind === 'list'}<ListSheet />{/if}

  <!-- The kit dismisses an alert before it reports the action: each alert acts on what it was shown for, kept here. -->
  {#if app.alert?.kind === 'delete-list' && deleting}
    {@const id = deleting.id}
    <!-- Story 008: asked by the list's name, Cancel first, Delete in red (iOS 18 Reminders' words). -->
    <nc-alert-controller presented preferred-style="alert" title={`Delete list “${deleting.name}”?`}
      message="This will delete all todos in this list."
      onactionTriggered={(event: CustomEvent<{ style: string }>) => { if (event.detail?.style === 'destructive') deleteList(id); else app.alert = null; }}>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Delete" action-style="destructive"></nc-alert-action>
    </nc-alert-controller>
  {:else if app.alert?.kind === 'refused'}
    {@const refusal = app.alert}
    <!-- Story 009, decision 006: a refused change is told in an alert, never a banner or toast. -->
    <nc-alert-controller presented preferred-style="alert" title="Change Not Saved" message={refusal.message}
      onactionTriggered={(event: CustomEvent<{ title: string }>) => dismissRefusal(refusal, event.detail?.title === 'Try Again')}>
      <nc-alert-action title="OK" action-style="cancel"></nc-alert-action>
      <nc-alert-action title="Try Again" action-style="default"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>
