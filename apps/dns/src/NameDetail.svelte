<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, nativeDisabled } from './attachments.js';
  import { app, back, choose, current, deleteRecord, others } from './dns.svelte.js';
  import RecordTile from './components/atoms/RecordTile.svelte';
  import { answers, keyOf } from './dns.js';

  let row = $derived(current());
  let siblings = $derived(row ? others(row) : []);
</script>

{#snippet backButton()}
  <Link iconOnly role="button" aria-label="Names" title="Names" data-action="back" data-testid="back-to-names" onClick={back}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}

<!-- The card's detail: the tile over the name and "Address record", the names it answers for, the name's other addresses
     and Delete, with how to change an address under it. -->
<section id="detail" class="dn-pane dn-detail" aria-label="DNS details" data-testid="inspector" inert={app.navOpen}>
  <Page pageContent={false}>
    <Navbar outline={false} left={row && app.compact ? backButton : undefined} />
    <PageContent class="dn-fill">
      {#if row}
        <div data-testid="record-detail">
          <header class="dn-hero">
            <RecordTile {row} large />
            <h2 id="record-title" class="dn-hero-title" tabindex="-1" data-testid="record-title">{row.name}</h2>
            <p class="dn-hero-subtitle">Address record</p>
          </header>
          <BlockTitle><h3 class="dn-heading">Answers for</h3></BlockTitle>
          <List mediaList inset strong dividers class="dn-answers" data-testid="record-answers">
            {#each answers(row) as name (name)}
              <ListItem title={name}>{#snippet subtitle()}<span class="dn-mono">{row.address}</span>{/snippet}</ListItem>
            {/each}
          </List>
          {#if siblings.length}
            <BlockTitle><h3 class="dn-heading" data-testid="other-addresses-heading">Other addresses</h3></BlockTitle>
            <List inset strong dividers>
              {#each siblings as item (keyOf(item))}
                <ListItem link="#" onClick={() => choose(keyOf(item))}
                  {@attach itemLink({ 'data-testid': 'other-address-' + keyOf(item), 'data-record': keyOf(item) })}>
                  {#snippet title()}<span class="dn-mono">{item.address}</span>{/snippet}
                </ListItem>
              {/each}
            </List>
          {/if}
          <div class="dn-actions">
            <span>
              <Button tonal round small color="red" type="button" class="dn-delete" disabled={app.busy} data-action="delete"
                data-testid="delete-record" onClick={deleteRecord} {@attach nativeDisabled(app.busy)}>
                <Icon f7="trash" aria-hidden="true" /><span>{siblings.length ? 'Delete This Address' : 'Delete Name'}</span>
              </Button>
            </span>
          </div>
          <p class="dn-note">To change this address, delete the name and add it again.</p>
        </div>
      {:else if app.board?.records.length}
        <EmptyState glyph="list_bullet" title="No Name Selected" message="Choose a name to see what the server answers for it."
          data-testid="detail-empty" />
      {/if}
    </PageContent>
  </Page>
</section>
