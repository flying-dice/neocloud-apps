<script lang="ts">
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

<nc-stack>
  <nc-screen title="Slash Commands">
    <nc-bar-item system-item="done" prominent onclick={() => closeSheet('commands')}></nc-bar-item>
    {#if sections.length}
      <nc-list>
        {#each sections as section (section.id)}
          <nc-section header={section.header}>
            {#each section.rows as row (row.id)}
              <nc-row text={row.title} subtitle={row.subtitle} data-testid={row.testid} onselect={row.onselect}></nc-row>
            {/each}
          </nc-section>
        {/each}
      </nc-list>
    {:else}
      <nc-content-unavailable-view image="command" text="No Commands" secondary-text="Give the assistant skills in Assistants to use them as commands here."></nc-content-unavailable-view>
    {/if}
  </nc-screen>
</nc-stack>
