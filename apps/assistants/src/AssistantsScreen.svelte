<script lang="ts">
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import SectionIndex from '@neocloud/kit/patterns/SectionIndex.svelte';
  import { KINDS, inScope, letter, nameParts, scopeTitle } from './model.ts';
  import { app, load, newAssistant, openAssistant } from './store.svelte.ts';

  // Contacts' list of people: the list's name as a large title, search, the assistants in A–Z sections with the last
  // word of each name bold, the letters down the trailing edge, + for a new assistant, swipe to delete.
  let query = $state('');
  const scope = $derived(app.scope ?? 'all');
  const shown = $derived(inScope(app.assistants, scope).filter(assistant => !query.trim()
    || assistant.name.toLowerCase().includes(query.trim().toLowerCase())
    || KINDS[assistant.kind].title.toLowerCase().includes(query.trim().toLowerCase())));
  const sections = $derived([...new Set(shown.map(assistant => letter(assistant.name)))].map(initial => ({
    id: initial, header: initial,
    rows: shown.filter(assistant => letter(assistant.name) === initial).map(assistant => ({
      id: 'assistant-' + assistant.id, parts: nameParts(assistant.name), label: assistant.name, avatar: undefined,
      selected: !app.compact && app.selected === assistant.id, testid: 'assistant-' + assistant.id,
      onselect: () => openAssistant(assistant.id),
      swipe: { trailing: [{ title: 'Delete', symbol: 'trash', destructive: true,
        onselect: () => (app.alert = { kind: 'delete', id: assistant.id }) }] },
    })),
  })));
</script>

<Screen title={scopeTitle(scope)} ground="plain" search="Search" onsearch={(text: string) => (query = text)}
  data-screen="list" data-testid="assistants-list"
  items={{ trailing: [{ systemItem: 'add', label: 'New Assistant', testid: 'new-assistant', onselect: newAssistant }] }}>
  {#if app.failed}
    <EmptyState centered symbol="exclamationmark.triangle" title="Assistants Didn’t Load" message="The node didn’t answer. Check your connection, then try again." action="Try Again" actionStyle="gray" onaction={load} />
  {:else if !app.loaded}
    <EmptyState centered loading title="Loading Assistants" />
  {:else if !shown.length}
    {#if query.trim()}
      <EmptyState centered symbol="magnifyingglass" title={`No Results for “${query.trim()}”`} message="Check the spelling or try a new search." />
    {:else}
      <EmptyState centered symbol="person.crop.circle" title="No Assistants" message="Assistants you add appear here." />
    {/if}
  {:else}
    <SectionIndex hidden={!!query.trim()}>
      <GroupedList appearance="plain" {sections} />
    </SectionIndex>
  {/if}
</Screen>
