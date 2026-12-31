<script lang="ts">
  import AssistantCard from './AssistantCard.svelte';
  import { chatBlocker } from './model.ts';
  import { app, checkAssistant, editAssistant, shareAssistant, showLogs } from './store.svelte.ts';
  import type { Assistant, CardAction, CardRow } from './types.ts';

  let { assistant }: { assistant: Assistant } = $props();

  // One that can't chat on this node has no messages or logs; its card says why.
  const runs = $derived(!chatBlocker(assistant, app.providers));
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

<nc-screen title="" data-screen="card" data-testid="card">
  <nc-bar-item system-item="edit" aria-label="Edit" data-testid="edit" onclick={() => editAssistant(assistant.id)}></nc-bar-item>
  <AssistantCard {assistant} {actions} {rows} />
</nc-screen>
