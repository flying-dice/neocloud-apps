<script lang="ts">
  import { KINDS, inScope, letter, nameParts, scopeTitle } from './model.ts';
  import { app, load, newAssistant, openAssistant } from './store.svelte.ts';

  // Contacts' list of people: search, the assistants in A–Z sections with the last word of each name bold, the letters
  // down the trailing edge, + for a new assistant, swipe to delete.
  let query = $state('');
  const scope = $derived(app.scope ?? 'all');
  const needle = $derived(query.trim().toLowerCase());
  const shown = $derived(inScope(app.assistants, scope).filter(assistant => !needle
    || assistant.name.toLowerCase().includes(needle) || KINDS[assistant.kind].title.toLowerCase().includes(needle)));
  const sections = $derived([...new Set(shown.map(assistant => letter(assistant.name)))]
    .map(initial => ({ initial, assistants: shown.filter(assistant => letter(assistant.name) === initial) })));
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" {...attributes}></nc-content-unavailable-view>
{/snippet}

<!-- The prototype's search field sits close under the bar, as Contacts' does (README: the design over the house look). -->
<nc-screen title={scopeTitle(scope)} ground="plain" data-screen="list" data-testid="assistants-list" style="--nc-search-after: -1px">
  <nc-bar-item system-item="add" aria-label="New Assistant" data-testid="new-assistant" onclick={newAssistant}></nc-bar-item>
  <nc-search placeholder="Search" onsearch={(event: CustomEvent<{ text: string }>) => (query = event.detail.text)}></nc-search>
  {#if app.failed}
    {@render empty({ image: 'exclamationmark.triangle', text: 'Assistants Didn’t Load', 'secondary-text': 'The node didn’t answer. Check your connection, then try again.',
      'button-title': 'Try Again', 'button-style': 'gray', onbuttonTapped: load })}
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Assistants' })}
  {:else if !shown.length}
    {#if needle}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${query.trim()}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else}
      {@render empty({ image: 'person.crop.circle', text: 'No Assistants', 'secondary-text': 'Assistants you add appear here.' })}
    {/if}
  {:else}
    <nc-section-index hide-index={needle ? '' : undefined}>
      <nc-list appearance="plain">
        {#each sections as section (section.initial)}
          <nc-section header={section.initial}>
            {#each section.assistants as assistant (assistant.id)}
              <nc-row aria-label={assistant.name} current={(!app.compact && app.selected === assistant.id) || undefined}
                data-testid={'assistant-' + assistant.id} onselect={() => openAssistant(assistant.id)}>
                <!-- Contacts sets a name with the last word bold. -->
                <span class="name">{#each nameParts(assistant.name) as part, index (index)}{#if index}{' '}{/if}{#if part.bold}<b>{part.text}</b>{:else}{part.text}{/if}{/each}</span>
                <nc-action swipe="trailing" title="Delete" symbol="trash" destructive
                  onselect={() => (app.alert = { kind: 'delete', id: assistant.id })}></nc-action>
              </nc-row>
            {/each}
          </nc-section>
        {/each}
      </nc-list>
    </nc-section-index>
  {/if}
</nc-screen>

<style>
  .name { padding: 11px 0; font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name b { font-weight: 600; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
</style>
