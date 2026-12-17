<script>
  import Messages from 'framework7-svelte/components/messages.svelte';
  import Message from 'framework7-svelte/components/message.svelte';
  import Card from 'framework7-svelte/components/card.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import { answered, optionStyle, rows, toolSummary } from './agent.js';
  import { answer } from './agents.svelte.js';

  /** `author` draws the agent's tile and name (Detail.svelte), as above the unavailable card. */
  let { chat, agent, author } = $props();

  const glyph = { done: 'checkmark_circle_fill', active: 'smallcircle_fill_circle', todo: 'circle' };
  const stateName = { done: 'done', active: 'in progress', todo: 'to do' };
</script>

<!-- The conversation (stories 010-012): the person's messages as Framework7 sent bubbles, then the agent's name, its
     words, plan and requests. Framework7's Messages draws the column; Agents lays it out itself, so its module is not
     started. -->
<Messages init={false} class="ag-chat" data-testid="agents-chat">
  {#each rows(chat.items) as row (row.id)}
    {#if row.kind === 'author'}
      {@render author(agent)}
    {:else if row.kind === 'user'}
      <Message type="sent" class="ag-said" data-testid="agents-said">
        {#snippet text()}<span class="ag-visually-hidden">{'You: '}</span>{row.text}{/snippet}
      </Message>
    {:else if row.kind === 'agent'}
      <p class="ag-reply" data-testid="agents-reply">{row.text}</p>
    {:else if row.kind === 'plan'}
      <Card class="ag-card" role="region" aria-labelledby={'plan-' + row.id} data-testid="agents-plan">
        <h3 id={'plan-' + row.id} class="ag-card-title"><Icon f7="list_bullet_below_rectangle" aria-hidden="true" /><span>{row.title || 'Plan'}</span></h3>
        <ul class="ag-steps">
          {#each row.steps as step, index (index)}
            <li data-state={step.state} data-testid={'agents-step-' + index}>
              <Icon f7={glyph[step.state] || 'circle'} class="ag-step-glyph" aria-hidden="true" />
              <span>{step.text}<span class="ag-visually-hidden">, {stateName[step.state]}</span></span>
            </li>
          {/each}
        </ul>
      </Card>
    {:else if row.kind === 'permission'}
      <Card class="ag-card ag-request" role="region" aria-labelledby={'request-' + row.id} data-testid="agents-permission">
        <h3 id={'request-' + row.id} class="ag-card-title"><Icon f7="hand_raised_fill" aria-hidden="true" /><span>Permission request</span></h3>
        <p class="ag-card-text">{row.title}</p>
        <!-- A command wider than the card scrolls inside it, so the keyboard must reach it (decision 013). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <pre class="ag-command" tabindex="0" role="region" aria-label="Command">{row.detail}</pre>
        {#if row.chosen}
          <p class="ag-card-text ag-secondary" data-testid="agents-permission-answer">{answered(row)}</p>
        {:else}
          <div class="ag-options">
            {#each row.options as option (option.id)}
              {@const look = optionStyle(row.options, option)}
              <Button type="button" small round fill={look === 'prominent'} tonal={look === 'gray'} class="ag-option"
                data-look={look} data-testid={'agents-option-' + option.id} onclick={() => answer(row, option)}>{option.label}</Button>
            {/each}
          </div>
        {/if}
      </Card>
    {:else if row.kind === 'tools'}
      <p class="ag-tools" data-testid="agents-tools"><Icon f7="wrench" aria-hidden="true" /><span>{toolSummary(row.tools)}</span></p>
    {:else if row.kind === 'note'}
      <p class="ag-note" data-testid="agents-note">{row.text}</p>
    {/if}
  {/each}
  {#if chat.working}
    <p class="ag-working" role="status" data-testid="agents-working"><Preloader size={14} aria-hidden="true" /><span>Working…</span></p>
  {/if}
</Messages>
