<script lang="ts">
  import { onMount } from 'svelte';
  import { app, answer, openProcess, start } from './store.svelte.ts';
  import { question } from './model.ts';
  import PlacesScreen from './PlacesScreen.svelte';
  import ProcessesScreen from './ProcessesScreen.svelte';
  import MachineScreen from './MachineScreen.svelte';
  import ProcessScreen from './ProcessScreen.svelte';
  import PartScreen from './PartScreen.svelte';

  // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, the list and the open program or part, a shell stack in
  // each of the kit's split view's columns. At rest the places are hidden; the list's sidebar button shows them, and the
  // item's expand button hides the list. On a phone: one stack, Processes › All Processes (or This Machine) › the item,
  // opening on the list. Going back clears what was open.
  const popped = (event: CustomEvent<{ screen?: HTMLElement }>) => {
    const shown = event.detail?.screen?.dataset.screen;
    if (shown === 'places') { app.place = null; app.selection = null; app.part = null; }
    if (shown === 'processes') app.selection = null;
    if (shown === 'machine') app.part = null;
  };
  const place = $derived(app.place ?? 'processes');
  const open = $derived(place === 'processes' ? openProcess() : null);
  const part = $derived(place === 'machine' ? app.part : null);
  const confirming = $derived(app.confirming && open && open.id === app.confirming.id ? { ...app.confirming, proc: open } : null);
  // The last question asked, kept while it leaves.
  let asked: typeof confirming = $state(null);
  $effect(() => { if (confirming) asked = confirming; });

  // Which arrangement the split view shows: one column or the columns side by side. Only the one showing is rendered,
  // so each screen is on the page once. Expanded, the item has the whole window.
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
  // Choosing a place hides the places again, as the prototype's columns do.
  $effect(() => { void app.chosen; if (split) split.displayMode = app.expanded ? 'secondaryOnly' : 'oneBesideSecondary'; });

  function cancelQuestion(event: KeyboardEvent) {
    if (!confirming || event.key !== 'Escape' || event.defaultPrevented || event.repeat) return;
    event.preventDefault();
    app.confirming = null;
  }

  onMount(start);
</script>

<svelte:window onkeydown={cancelQuestion} />

<nc-app data-testid="processes">
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary" preferred-split-behavior="tile"
    preferred-primary-column-width="320" preferred-supplementary-column-width="380"
    display-mode-button-visibility={app.expanded ? 'never' : 'automatic'} {@attach columns}>
    {#if app.compact}
      <nc-stack slot="compact" onpop={popped}>
        <PlacesScreen />
        {#if app.place === 'processes'}<ProcessesScreen />{:else if app.place === 'machine'}<MachineScreen />{/if}
        {#if app.place && open}<ProcessScreen proc={open} />{:else if app.place && part}<PartScreen {part} />{/if}
      </nc-stack>
    {:else}
      <nc-stack slot="primary"><PlacesScreen /></nc-stack>
      <nc-stack slot="supplementary">{#if place === 'processes'}<ProcessesScreen />{:else}<MachineScreen />{/if}</nc-stack>
      <nc-stack slot="secondary">
        {#if open}
          <ProcessScreen proc={open} />
        {:else if part}
          {#key part}<PartScreen {part} />{/key}
        {:else}
          <nc-screen title="" ground="grouped">
            {#if place === 'processes'}
              <nc-content-unavailable-view class="fill" image="list.bullet" text="No Process Selected" secondary-text="Choose a process to see its details and end it."></nc-content-unavailable-view>
            {:else}
              <nc-content-unavailable-view class="fill" image="server.rack" text="No Part Selected" secondary-text="Choose a part of the machine to see its detail."></nc-content-unavailable-view>
            {/if}
          </nc-screen>
        {/if}
      </nc-stack>
    {/if}
  </nc-split-view-controller>

  <!-- The question before an ending: an action sheet, naming the program and its PID; Cancel (or Escape) sends nothing. -->
  <!-- It stays on the page once asked, so it fades as it goes and its answer arrives after it has gone. -->
  {#if asked}
    {@const words = question(asked.ending, asked.proc)}
    {@const choice = asked}
    <nc-alert-controller source={asked.source ?? null} presented={(confirming?.id === asked.id && confirming.ending === asked.ending) || undefined} preferred-style="actionSheet"
      title={words.title} message={words.message}
      onactionTriggered={(event: CustomEvent<{ index: number }>) => answer(choice, event.detail?.index === 0)}
      ondidDismiss={() => (app.confirming = null)}>
      <nc-alert-action title={asked.ending === 'terminate' ? 'Terminate' : 'Force Terminate'}
        action-style={asked.ending === 'terminate' ? 'default' : 'destructive'}></nc-alert-action>
      <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
    </nc-alert-controller>
  {/if}
</nc-app>

<style>
  .fill { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
