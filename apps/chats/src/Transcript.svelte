<script lang="ts">
  import MessageBubble from '@neocloud/kit/patterns/MessageBubble.svelte';
  import Markdown from '@neocloud/kit/patterns/Markdown.svelte';
  import { attrs } from '@neocloud/kit/patterns/attrs.js';
  import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import { isGroup, rows, sender, stamp } from './model.ts';
  import { answer, assistantById, nameOf } from './store.svelte.ts';
  import type { Chat, PermissionItem, PermissionOption, TranscriptRow } from './types.ts';

  let { chat }: { chat: Chat } = $props();

  // As Messages: the conversation opens on its latest message and stays there as replies come in and as the keyboard
  // opens (the window shrinks to the space above it).
  let end: HTMLElement | undefined;
  const latest = () => requestAnimationFrame(() => end?.scrollIntoView({ block: 'end' }));
  $effect(() => { void chat.items.length; void chat.working; latest(); });
  $effect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    viewport.addEventListener('resize', latest);
    return () => viewport.removeEventListener('resize', latest);
  });

  // A date line above each run more than 15 minutes after the one before (items saved before times were kept have
  // none), and in a group the speaker's name over the first of their replies in a row.
  const GAP = 15 * 60_000;
  const lines = $derived(rows(chat.items).map((item: TranscriptRow, index, all) => {
    const before = all[index - 1];
    const caption = item.at && (!before?.at || new Date(item.at).getTime() - new Date(before.at).getTime() > GAP) ? stamp(item.at) : null;
    const speaker = isGroup(chat) && item.kind !== 'user'
      && (caption || !before || before.kind === 'user' || sender(chat, before) !== sender(chat, item)) ? sender(chat, item) : null;
    return { item, caption, speaker };
  }));

  // A request's options in the assistant's order: the first that allows is tinted, other allowing ones grey, a refusal red.
  const look = (options: PermissionOption[], option: PermissionOption) => option.kind === 'reject' ? { configuration: 'tinted', 'tint-color': 'systemRed' }
    : { configuration: options.find(entry => entry.kind !== 'reject') === option ? 'tinted' : 'gray' };
  const chosenLabel = (item: PermissionItem) => {
    if (item.chosen === 'stopped') return 'Stopped before you answered.';
    const label = item.options.find(option => option.id === item.chosen)?.label ?? item.chosen;
    return item.mode ? `${label}, by ${item.mode} mode.` : `You chose ${label}.`;
  };
</script>

<!-- The conversation, as the prototype: the person's messages in blue bubbles with no tail, the assistant's replies as
     plain Markdown text on the ground, its tool use and permission requests between them. -->
<div class="transcript" data-testid="transcript">
  {#each lines as { item, caption, speaker } (item.id)}
    {#if caption}<p class="caption"><b>{caption.day}</b> {caption.time}</p>{/if}
    {#if speaker}
      <p class="speaker"><img src={assistantById(speaker)?.picture || monogram(nameOf(speaker), 20)} alt="" width="20" height="20" />{nameOf(speaker)}</p>
    {/if}
    {#if item.kind === 'user'}
      <MessageBubble from="me" tail={false}>{item.text}</MessageBubble>
    {:else if item.kind === 'agent'}
      {#if item.text}<Markdown class="reply" text={item.text} />{/if}
    {:else if item.kind === 'tools'}
      <p class="secondary"><nc-image-view image="wrench.and.screwdriver" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view>{item.tools.length === 1 ? item.tools[0] : `${item.tools.length} tools: ${item.tools[0]} and ${item.tools.length - 1} more`}</p>
    {:else if item.kind === 'plan'}
      <!-- The agent's plan: each step ticked when done, the one in hand bold, the rest dimmed. -->
      <section class="card" aria-label="Plan">
        <h3><nc-image-view image="list.bullet" tint-color="label" aria-hidden="true"></nc-image-view>Plan</h3>
        <ul class="steps">
          {#each item.entries ?? [] as step, index (index)}
            <li class={step.status}>
              <nc-image-view image={step.status === 'completed' ? 'checkmark.circle.fill' : step.status === 'in_progress' ? 'circle.inset.filled' : 'circle'}
                tint-color={step.status === 'pending' ? 'secondaryLabel' : 'tintColor'} aria-hidden="true"></nc-image-view>
              <span>{step.content}</span>
            </li>
          {/each}
        </ul>
      </section>
    {:else if item.kind === 'permission'}
      <section class="card" aria-label="Permission request">
        <h3><nc-image-view image="hand.raised.fill" tint-color="label" aria-hidden="true"></nc-image-view>Permission Request</h3>
        <p>{item.title}</p>
        {#if item.detail}<pre>{item.detail}</pre>{/if}
        {#if item.chosen}
          <p class="secondary">{chosenLabel(item)}</p>
        {:else}
          <div class="options">
            {#each item.options as option (option.id)}
              <nc-button {@attach attrs(look(item.options, option))} button-size="small" corner-style="capsule" title={option.label}
                onprimaryActionTriggered={() => answer(chat.id, item.id, option)}></nc-button>
            {/each}
          </div>
        {/if}
      </section>
    {/if}
  {/each}
  {#if chat.working}
    <p class="secondary" role="status"><nc-activity-indicator-view animating indicator-style="medium" aria-hidden="true"></nc-activity-indicator-view>Working…</p>
  {/if}
  <!-- Where "latest" scrolls to: clear of the composer that sits over the foot of the conversation. -->
  <span class="end" bind:this={end} aria-hidden="true"></span>
</div>

<style>
  /* The prototype's conversation (DetailView.swift): 12 pt in from each side, 6 pt between items, and the items at the
     foot of the space above the composer when they don't fill it, as Messages keeps the latest beside the field. */
  .transcript { display: flex; flex: 1; flex-direction: column; justify-content: flex-end; gap: 6px; padding: 12px 12px 22px;
    font: var(--nc-font-body); line-height: 22px; }
  /* The reply's 4 pt above and below, as the prototype pads its MarkdownView. */
  .transcript :global(.reply) { margin: 4px 6px; }
  .transcript :global(.bubble:is(.me, .them)) { max-width: min(520px, 100%); margin-inline: 0; }
  .caption { align-self: center; margin: 10px 0 2px; font: var(--nc-font-caption1); line-height: 14px; color: var(--nc-color-secondary-label); }
  .caption:first-child { margin-top: 0; }
  .caption b { font-weight: 600; }
  .speaker { display: flex; align-self: flex-start; align-items: center; gap: 6px; height: 20px; margin: 6px 6px 0; font: var(--nc-font-caption1); color: var(--nc-color-secondary-label); }
  .speaker img { border-radius: 50%; }
  p, h3, pre { margin: 0; }
  .card { display: grid; gap: 8px; margin: 4px 0; padding: 14px; border-radius: 14px; background: var(--nc-color-secondary-system-background, #f2f2f7); }
  h3 { display: flex; align-items: center; gap: 8px; font: var(--nc-font-subheadline); font-weight: 600; }
  /* A card's lines as SwiftUI frames them: its text on 20 pt, its command on 16. */
  .card p { line-height: 20px; }
  pre { overflow-x: auto; white-space: pre-wrap; font: 13px/16px ui-monospace, Menlo, monospace; color: var(--nc-color-secondary-label); }
  .options { display: flex; flex-wrap: wrap; gap: 8px; }
  .steps { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; font: var(--nc-font-subheadline); }
  .steps li { display: flex; align-items: center; gap: 8px; }
  .steps .in_progress { font-weight: 600; }
  .steps .pending { color: var(--nc-color-secondary-label); }
  .secondary { display: flex; align-self: flex-start; align-items: center; gap: 6px; margin: 0 6px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  nc-image-view { width: 15px; height: 15px; flex: none; }
  /* Takes no room: not a flex item's gap after the last message. */
  .end { display: block; height: 0; margin-top: -6px; scroll-margin-bottom: 72px; }
</style>
