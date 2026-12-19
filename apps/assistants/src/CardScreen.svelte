<script lang="ts">
  import Screen from '@neocloud/kit/patterns/Screen.svelte';
  import AssistantCard from './AssistantCard.svelte';
  import { checkAssistant, editAssistant, shareAssistant, showLogs } from './store.svelte.ts';
  import type { Assistant, CardAction, CardRow } from './types.ts';

  let { assistant }: { assistant: Assistant } = $props();

  // Only a container assistant can chat on this node.
  const runs = $derived(assistant.kind === 'container');
  // Message and Start Chat open Chats with this assistant on the To: line.
  const chat = () => { location.href = new URL('../chats/?to=' + assistant.id, document.baseURI).href; };

  // Contacts' message, call, video and mail, for an assistant.
  const actions: CardAction[] = $derived([
    { title: 'message', symbol: 'message.fill', disabled: !runs, onselect: chat },
    { title: 'check', symbol: 'stethoscope', onselect: () => checkAssistant(assistant.id) },
    { title: 'logs', symbol: 'doc.text.fill', disabled: !runs, onselect: () => showLogs(assistant.id) },
    { title: 'share', symbol: 'square.and.arrow.up.fill', onselect: () => shareAssistant(assistant) },
  ]);
  const rows: CardRow[] = $derived([
    { id: 'start-chat', title: 'Start Chat', disabled: !runs, onselect: chat, testid: 'start-chat' },
    { id: 'share', title: 'Share Assistant', onselect: () => shareAssistant(assistant), testid: 'share-assistant' },
  ]);
</script>

<Screen title="" ground="grouped" data-screen="card" data-testid="card"
  items={{ trailing: [{ systemItem: 'edit', label: 'Edit', testid: 'edit', onselect: () => editAssistant(assistant.id) }] }}>
  <AssistantCard {assistant} {actions} {rows} />
</Screen>
