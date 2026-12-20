<script>
  import ProcessOverview from './components/organisms/ProcessOverview.svelte';
  import EmptyState from './EmptyState.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { app, backToList, confirmEnding, currentProcess, endingReason, processes, scope, selectProcess } from './processes.svelte.js';
  import { command, displayName, executable, family, isScoped, owner, usage } from './process.js';
  import { rowLink } from './elements.js';

  let row = $derived(app.selected);
  let current = $derived(currentProcess());
  let reason = $derived(endingReason());
  let related = $derived(row && current ? family(row, processes()) : { parent: undefined, children: [] });
  let shownPane = $derived(app.section === 'processes' && (!app.compact || app.showDetail));
  const follow = other => {
    const latest = processes().find(({ id }) => id === other.id);
    if (latest) selectProcess(latest);
  };
  const parentText = () => row.ppid ? (isScoped(scope()) ? 'Unavailable in this scope' : 'Not running') : 'None';
</script>

{#snippet back()}
  <!-- The phone's way back to the list: the list's name beside the chevron, a 44-point target -->
  <Link id="back" class="processes-back" aria-label="Back to Processes" data-testid="back-to-processes" tabindex="0" onClick={backToList}>
    <Icon aria-hidden="true" f7="chevron_left" /><span>Processes</span>
  </Link>
{/snippet}
{#snippet title()}
  <h2 id="inspector-title" class="processes-heading" tabindex="-1" data-testid="inspector-title">Process</h2>
{/snippet}

<!-- Framework7's View keeps only its own props: the column around it carries the pane's name, test id and inertness. -->
<section id="inspector" class="processes-detail-view" aria-labelledby="inspector-title" data-testid="inspector"
  inert={app.sidebarOpen || !shownPane}>
  <View>
    <Page>
      <Navbar large titleLarge={title} outline={false} left={app.compact ? back : undefined} />
      <div data-testid="process-detail">
        <!-- Nothing is selected until someone chooses a row, so the inspector stays empty while the first reading loads -->
        {#if !row || !app.reading}
          <EmptyState glyph="square_stack_3d_up" title="No Process Selected" heading="h3"
            message="Pick a process to see its details and end it." />
        {:else}
          <ProcessOverview {row} current={!!current} scope={scope()} {reason} result={app.result}
            onRequest={confirmEnding} />
          <div data-testid="process-facts">
            <section aria-labelledby="usage-title">
              <BlockTitle id="usage-title" role="heading" aria-level="4">Usage</BlockTitle>
              <List strong inset dividers class="processes-facts">
                {#each usage(row) as [key, value] (key)}<ListItem title={key} after={value} />{/each}
              </List>
            </section>
            <section aria-labelledby="identity-title">
              <BlockTitle id="identity-title" role="heading" aria-level="4">Process Identity</BlockTitle>
              <List strong inset dividers class="processes-facts">
                <ListItem title="User" after={owner(row, scope())} />
                {#if related.parent}
                  <ListItem link noChevron title="Parent" after={displayName(related.parent) + ' · ' + related.parent.pid}
                    onClick={() => follow(related.parent)}
                    {@attach rowLink({ 'data-testid': 'related-process', 'data-related-id': related.parent.id })} />
                {:else}
                  <ListItem title="Parent" after={parentText()} />
                {/if}
                {#if executable(row)}
                  <ListItem title="Executable">{#snippet after()}<span class="processes-mono">{executable(row)}</span>{/snippet}</ListItem>
                {/if}
                {#if row.label && row.label !== row.name}<ListItem title="Process Name" after={row.name} />{/if}
                {#if isScoped(scope())}
                  <!-- Story 017: a scoped node's process is followed by the provider's identity. The card's provider draws none. -->
                  <ListItem title="Identity" after={row.id} />
                {/if}
              </List>
            </section>
            {#if related.children.length}
              <section aria-labelledby="children-title">
                <BlockTitle id="children-title" role="heading" aria-level="4">Children</BlockTitle>
                <List strong inset dividers class="processes-facts">
                  {#each related.children as child (child.id)}
                    <ListItem link noChevron title={'PID ' + child.pid} after={displayName(child)} onClick={() => follow(child)}
                      {@attach rowLink({ 'data-testid': 'related-process', 'data-related-id': child.id })} />
                  {/each}
                </List>
              </section>
            {/if}
            {#if command(row)}
              <section aria-labelledby="command-title">
                <BlockTitle id="command-title" role="heading" aria-level="4">Command</BlockTitle>
                <Block strong inset class="processes-command"><p class="processes-mono">{command(row)}</p></Block>
              </section>
            {/if}
          </div>
        {/if}
      </div>
    </Page>
  </View>
</section>
