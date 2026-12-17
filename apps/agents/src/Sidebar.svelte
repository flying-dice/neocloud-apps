<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import EmptyState from './EmptyState.svelte';
  import AgentDirectory from './components/organisms/AgentDirectory.svelte';
  import { collectionTitle } from './collection.js';
  import { agentById, agents, app, chats, chooseAgent, chooseChat, chooseType, load, showInfo } from './agents.svelte.js';

  const label = 'Agents';
</script>

<!-- Framework7 fades the two labels. Only the heading names the collection to VoiceOver. -->
{#snippet collapsed()}<span aria-hidden="true">{label}</span>{/snippet}
{#snippet heading()}<h1 id="agents-title" class="ag-large-title" data-testid="agents-title">{label}</h1>{/snippet}

{#snippet addAgent()}
  <Link iconOnly class="ag-bar-icon" role="button" aria-label="Add Agent" id="agents-add" data-testid="agents-add"
    onclick={event => chooseType(event.currentTarget)}>
    <Icon f7="plus" aria-hidden="true" />
  </Link>
{/snippet}

<!-- The registry: the agents with their info buttons, Add Agent and the chats, on the grouped ground (decision 005). -->
<aside class="ag-pane ag-sidebar" aria-labelledby="agents-title" data-testid="agents-sidebar">
  <Page class="nc-collection" pageContent={false} withNavbarLarge>
    <Navbar outline={false} large title={app.compact ? collapsed : undefined} titleLarge={heading}
      {@attach app.compact ? collectionTitle : undefined} data-testid="agents-sidebar-toolbar" />
    {#if app.compact && app.registry}
      <CollectionToolbar>{@render addAgent()}</CollectionToolbar>
    {/if}
    <PageContent>
      {#if app.failed && !app.registry}
        <Block class="ag-registry-status" aria-labelledby="registry-status-title">
          <h2 id="registry-status-title" class="ag-section-title">Agents unavailable</h2>
          <p class="ag-error" role="alert">{app.loadError}</p>
          <Button type="button" id="agents-retry" class="ag-inline-button" tonal round aria-disabled={app.loading ? 'true' : undefined}
            data-testid="agents-retry" onclick={load}>Retry</Button>
        </Block>
      {:else if !app.registry}
        <!-- While the registry loads: the agents' rows, Add Agent and the chats as Framework7 skeletons in the real rows'
             boxes. -->
        <div class="ag-loading" aria-busy="true" data-testid="agents-loading">
          <p class="ag-visually-hidden" role="status">Loading agents</p>
          <div aria-hidden="true">
            <BlockTitle class="ag-section-title ag-registered-title skeleton-text">Registered</BlockTitle>
            <List mediaList noChevron class="ag-agents skeleton-text skeleton-effect-wave">
              {#each ['Release reviewer', 'Docs assistant', 'Local helper'] as name (name)}
                <ListItem title={name} subtitle="wss://agents.example.test" data-testid="agents-skeleton-row">
                  {#snippet media()}<span class="ag-tile skeleton-block"></span>{/snippet}
                </ListItem>
              {/each}
            </List>
            {#if !app.compact}
              <div class="ag-add skeleton-text skeleton-effect-wave"><span class="ag-add-glyph"></span><span>Add Agent</span></div>
            {/if}
            <BlockTitle class="ag-section-title ag-chats-title skeleton-text skeleton-effect-wave">Chats</BlockTitle>
            <List mediaList noChevron class="ag-chats skeleton-text skeleton-effect-wave">
              {#each ['Review the release notes', 'Summarize the handbook'] as title (title)}
                <ListItem {title} subtitle="Docs assistant · Yesterday" />
              {/each}
            </List>
          </div>
        </div>
      {:else if app.compact && !agents().length && !chats().length}
        <EmptyState glyph="person_crop_circle" title="No Agents" message="Remote registrations appear here."
          data-testid="agents-empty-registry" />
      {:else}
        <AgentDirectory registrations={agents()} conversations={chats()} compact={app.compact}
          open={app.open} infoId={app.info?.id} {agentById} {chooseAgent} {chooseChat} {chooseType} {showInfo} />
      {/if}
    </PageContent>
  </Page>
</aside>
