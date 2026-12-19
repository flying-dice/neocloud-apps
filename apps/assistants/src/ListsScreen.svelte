<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { KINDS, KIND_IDS, inScope, scopeTitle } from './model.js';
  import { app, openScope } from './store.svelte.js';

  // Contacts' Lists, as one list: all assistants, then one row per kind, each with its count and a chevron.
  const row = (scope, symbol) => ({
    id: 'scope-' + scope, title: scopeTitle(scope), symbol, value: inScope(app.assistants, scope).length,
    imageWidth: 34, accessory: 'chevron', selected: !app.compact && app.scope === scope, testid: 'scope-' + scope,
    onselect: () => openScope(scope),
  });
  const sections = $derived([{ id: 'lists', rows: [row('all', 'person.3'), ...KIND_IDS.map(id => row(id, KINDS[id].symbol))] }]);
</script>

<Screen title="Lists" ground="grouped" data-screen="lists" data-testid="lists">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
