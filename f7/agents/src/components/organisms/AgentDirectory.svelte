<script>
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import RegistrationRow from '../molecules/RegistrationRow.svelte';
  import { itemLink, linkClick } from '../../attachments.js';
  import { ago } from '../../agent.js';

  let { registrations, conversations, compact, open, infoId, agentById, chooseAgent, chooseChat, chooseType, showInfo } = $props();
  const current = selected => !compact && selected;
</script>

<section aria-labelledby="registered-title">
  <BlockTitle class="ag-section-title ag-registered-title"><h2 id="registered-title" class="ag-heading">Registered</h2></BlockTitle>
  <List mediaList noChevron class="ag-agents" ul={false}>
    <ul aria-labelledby="registered-title" data-testid="agents-list">
      {#each registrations as agent (agent.id)}
        <RegistrationRow {agent} current={current(open?.agent === agent.id)} expanded={infoId === agent.id}
          onchoose={chooseAgent} oninfo={showInfo} />
      {/each}
    </ul>
  </List>
  {#if !compact}
    <Link class="ag-add" role="button" id="agents-add" data-testid="agents-add" onclick={event => chooseType(event.currentTarget)}>
      <Icon f7="plus_circle" class="ag-add-glyph" aria-hidden="true" /><span>Add Agent</span>
    </Link>
  {/if}
</section>
<section aria-labelledby="chats-title">
  <BlockTitle class="ag-section-title ag-chats-title"><h2 id="chats-title" class="ag-heading">Chats</h2></BlockTitle>
  {#if conversations.length}
    <List mediaList noChevron class="ag-chats" data-testid="agents-chats">
      {#each conversations as chat (chat.id)}
        {@const name = agentById(chat.agent)?.name || 'Removed agent'}
        {@const active = current(open?.chat === chat.id)}
        <ListItem link="#" title={chat.title} subtitle={`${name} · ${ago(chat.updated)}`} selected={active}
          {@attach linkClick(() => chooseChat(chat.id))}
          {@attach itemLink({ id: 'chat-' + chat.id, role: 'button', 'aria-label': `${chat.title}, ${name}, ${ago(chat.updated)}`,
            'aria-current': active ? 'true' : null, 'data-testid': 'agents-chat-' + chat.id })} />
      {/each}
    </List>
  {:else}
    <p class="ag-no-chats" data-testid="agents-no-chats">No Chats</p>
  {/if}
</section>
