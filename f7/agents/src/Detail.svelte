<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Toolbar from 'framework7-svelte/components/toolbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Input from 'framework7-svelte/components/input.svelte';
  import Card from 'framework7-svelte/components/card.svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import Transcript from './Transcript.svelte';
  import EmptyState from './EmptyState.svelte';
  import { nativeDisabled } from './attachments.js';
  import { placeholder } from './agent.js';
  import {
    agentById, agents, app, canChat, chatAgent, chats, chooseEffort, draft, EFFORTS, openAgent, send, setDraft, showInfo, showList, stop, working,
  } from './agents.svelte.js';

  // While a chat loads, its agent is known from the list, so the composer is already in place (Send does nothing until
  // the chat is in). A chat that failed to load keeps its error alone.
  const listed = () => chats().find(chat => chat.id === app.open?.chat);
  let agent = $derived(openAgent() ?? (app.open?.chat && !app.chatError ? agentById(listed()?.agent) : undefined));
  let live = $derived(canChat(agent));

  // A chat's title is in the list already, so it stands in the bar while the chat loads.
  let title = $derived(app.open?.chat
    ? (app.chat?.title ?? listed()?.title ?? '')
    : live ? 'New chat' : agent?.name ?? '');

  function keydown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void send();
    }
  }
</script>

{#snippet back()}
  <Link class="ag-bar-icon ag-back" role="button" id="agents-back" aria-label="Agents" data-testid="agents-back" onclick={showList}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet heading()}<h2 id="detail-title" class="ag-bar-title" tabindex="-1" data-testid="agents-detail-title">{title}</h2>{/snippet}
{#snippet info()}
  <Link class="ag-bar-icon" role="button" id="agents-detail-info" aria-label="Info for selected agent" aria-haspopup="dialog"
    data-testid="agents-detail-info" onclick={event => showInfo(agent.id, event.currentTarget)}>
    <Icon f7="info_circle" aria-hidden="true" />
  </Link>
{/snippet}
<!-- The reading pane on the primary ground (decision 013): the chat, the blank chat, the agent that cannot chat yet, or
     the empty pane. The composer follows the transcript in the DOM, so Tab meets it last, as on screen. -->
<section id="detail-pane" class="ag-pane ag-detail" aria-label="Agent detail" data-testid="agents-detail">
  <Page pageContent={false}>
    {#if !app.open}
      <!-- The bar stands while the registry loads, so only the message arrives with it. -->
      <Navbar outline={false} aria-hidden="true" data-testid="agents-empty-toolbar" />
      <PageContent>
        {#if app.registry}
          <EmptyState glyph={agents().length ? 'bubble_left_bubble_right' : 'cube'} title="No Chat Open" data-testid="agents-empty"
            message={agents().length ? 'Choose an agent from the list.' : 'Add a remote agent to get started.'} />
        {/if}
      </PageContent>
    {:else}
      <Navbar outline={false} class="nc-centered" left={app.compact ? back : undefined} title={heading} right={agent && !live ? info : undefined}
        data-testid="agents-detail-toolbar" />
      <PageContent class="ag-reading">
        {#if agent && !live}
          <!-- The real provider today: the registration and why it can't chat (story 020). -->
          <div class="ag-chat">
            <Card class="ag-card" aria-labelledby="availability-title" data-testid="agents-chat-unavailable">
              <h3 id="availability-title" class="ag-card-title"><Icon f7="info_circle" aria-hidden="true" /><span>Chat unavailable</span></h3>
              <p class="ag-card-text">{app.registry.providers[agent.kind]?.reason || 'This node has no provider for this agent.'}</p>
            </Card>
          </div>
        {:else if app.open.agent || !app.chat}
          {#if app.chatError}
            <EmptyState glyph="exclamationmark_triangle" title="Nothing to Show" message={app.chatError} data-testid="agents-chat-error" />
          {:else if app.open.agent}
            <EmptyState glyph="bubble_left_bubble_right" title="Start a Chat" data-testid="agents-blank"
              message={`Ask ${agent.name} a question or describe a task. The chat is saved when you send the first message.`} />
          {:else}
            <!-- While the chat loads: the person's message, the agent's name and the first lines of its reply as
                 Framework7 skeletons. The aria-hidden sentences are sizing filler that skeleton-text hides, not
                 content: they set the lengths of the skeleton's lines. -->
            <div class="ag-chat" aria-busy="true" data-testid="agents-chat-loading">
              <p class="ag-visually-hidden" role="status">Loading the chat</p>
              <div class="skeleton-text skeleton-effect-wave" aria-hidden="true">
                <p class="ag-skeleton-bubble">Review the release notes before we share them.</p>
                <p class="ag-reply">I’ll check the draft for missing changes and call out anything that needs a clearer explanation.</p>
              </div>
            </div>
          {/if}
        {:else}
          <div data-testid="agents-transcript">
            <Transcript chat={app.chat} />
          </div>
        {/if}
      </PageContent>
      {#if agent}
        <Toolbar bottom class="ag-composer" data-testid="agents-composer">
          {#if live && app.composerError}
            <p class="ag-error ag-composer-error" role="alert" data-testid="agents-composer-error">{app.composerError}</p>
          {/if}
          {#if live}
            <!-- One line of field at rest. Once the person focuses it, types, or the agent is working, a second row opens
                 with the effort for the next message and Send (or Stop). -->
            <div class="ag-composer-card" class:ag-composer-open={working()}>
              <Input type="textarea" wrap={false} resizable class="ag-field" aria-label="Message" placeholder={placeholder(agent.name)}
                rows="1" value={draft()} data-testid="agents-message" oninput={event => setDraft(event.currentTarget.value)}
                onkeydown={keydown} />
              <div class="ag-composer-row">
                <Button type="button" small round tonal class="ag-effort" popoverOpen=".ag-effort-popover" aria-haspopup="menu"
                  aria-label={'Effort: ' + app.effort} data-testid="agents-effort">
                  <Icon f7="speedometer" aria-hidden="true" /><span>{app.effort}</span>
                </Button>
                {#if working()}
                  <Button type="button" fill round id="agents-send" class="ag-send" aria-label="Stop" data-testid="agents-stop" onclick={stop}>
                    <Icon f7="stop_fill" aria-hidden="true" />
                  </Button>
                {:else}
                  <!-- Disabled, and dimmed, until there is something to send, as the system's own send button is. -->
                  <Button type="button" fill round disabled={!draft().trim()} id="agents-send" class="ag-send" aria-label="Send"
                    data-testid="agents-send" {@attach nativeDisabled(!draft().trim())} onclick={() => void send()}>
                    <Icon f7="arrow_up" aria-hidden="true" />
                  </Button>
                {/if}
              </div>
            </div>
            <Popover class="ag-effort-popover">
              <div class="ag-effort-list" role="menu" aria-label="Effort">
                {#each EFFORTS as effort (effort)}
                  <Link popoverClose role="menuitemradio" aria-checked={app.effort === effort} class="ag-effort-item"
                    data-testid={'agents-effort-' + effort.toLowerCase()} onclick={() => chooseEffort(effort)}>
                    <span>{effort}</span>{#if app.effort === effort}<Icon f7="checkmark" aria-hidden="true" />{/if}
                  </Link>
                {/each}
              </div>
            </Popover>
          {:else}
            <Input type="textarea" wrap={false} class="ag-field" aria-label="Message unavailable" placeholder="Chat unavailable"
              rows="1" disabled data-testid="agents-message" />
            <Button type="button" fill round disabled id="agents-send" class="ag-send" aria-label="Send unavailable"
              data-testid="agents-send" {@attach nativeDisabled(true)}>
              <Icon f7="arrow_up" aria-hidden="true" />
            </Button>
          {/if}
        </Toolbar>
      {/if}
    {/if}
  </Page>
</section>
