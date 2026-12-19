<script lang="ts">
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import EmptyState from '@neocloud/kit/patterns/EmptyState.svelte';
  import { commandsOf, members } from './model.ts';
  import { app, assistantById, chatById, closeSheet, nameOf } from './store.svelte.ts';
  import type { SheetOf } from './types.ts';

  let { sheet }: { sheet: SheetOf<'commands'> } = $props();

  // The slash commands the chat's assistants offer (a command per skill): choosing one starts the message with it.
  const chat = $derived(chatById(sheet.chat));
  const sections = $derived(chat ? members(chat).map(id => ({ id: 'a' + id, header: members(chat).length > 1 ? nameOf(id) : undefined,
    rows: commandsOf(assistantById(id)).map(command => ({ id: id + command.name, title: command.name, subtitle: command.detail,
      testid: 'command-' + command.name, onselect: () => {
        const draft = (app.drafts[chat.id] ?? '').replace(/^\/\S*\s*/, '');
        app.drafts[chat.id] = command.name + ' ' + draft;
        closeSheet('commands');
      } })) })).filter(section => section.rows.length) : []);
</script>

<NavigationStack bar="solid" largeTitles={false}>
  <Screen title="Slash Commands" ground="grouped" items={{ trailing: [{ systemItem: 'done', prominent: true, onselect: () => closeSheet('commands') }] }}>
    {#if sections.length}
      <GroupedList appearance="insetGrouped" {sections} />
    {:else}
      <EmptyState symbol="command" title="No Commands" message="Give the assistant skills in Assistants to use them as commands here." />
    {/if}
  </Screen>
</NavigationStack>
