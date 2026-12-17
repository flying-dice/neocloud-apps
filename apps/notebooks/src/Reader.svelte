<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink } from './attachments.js';
  import { backlinkExcerpt, editDraft, graph, metadata, readBody, relatedNotes, setMode, state, timestamp } from './workspace.svelte.js';

  let { note } = $props();
  let showingGraph = $derived(state.filter === 'graph');
  let writing = $derived(state.mode === 'Write' || !note);
  let editing = $derived(writing && (note || state.conflict === 'deleted') && !showingGraph);
  let lines = $derived(state.draft ? state.draft.split('\n').length : 0);
  let backlinks = $derived(note && !writing ? state.notes
    .filter(candidate => candidate.id !== note.id)
    .map(candidate => ({ candidate, excerpt: backlinkExcerpt(candidate, note.title) }))
    .filter(item => item.excerpt) : []);
  let related = $derived(note && !writing ? relatedNotes(note).map(candidate => ({ candidate })) : []);
  let tags = $derived(note && !writing ? metadata(note.body).tags : []);
  // The iPhone card centres Notebooks between Back and its capsule; the iPad card puts Note at the leading edge.
  let barText = $derived(showingGraph ? 'Graph' : note ? (state.compact ? 'Notebooks' : 'Note') : '');
</script>

{#snippet back()}
  <Link id="note-back" role="button" data-action="back" aria-label={showingGraph ? 'Notebooks' : 'Notes list'} data-testid="note-back">
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}
  <h2 class="nb-bar-title" id={showingGraph ? 'detail-title' : undefined} tabindex="-1"
    data-testid={showingGraph ? undefined : 'reader-compact-title'}>{barText}</h2>
{/snippet}
{#snippet actions()}
  <!-- The iPhone card: Bookmark and More together in the bar's one glass capsule. The iPad card's Note bar has More only,
       with Bookmark in it. -->
  {#if state.compact}
    <Link role="button" data-action="bookmark" aria-pressed={String(note.bookmarked)}
      aria-label={note.bookmarked ? 'Remove Bookmark' : 'Bookmark'} data-testid="bookmark">
      <Icon f7={note.bookmarked ? 'bookmark_fill' : 'bookmark'} aria-hidden="true" />
    </Link>
  {/if}
  <Link role="button" data-action="note-menu" aria-label="Note actions" aria-haspopup="menu" data-testid="note-actions">
    <Icon f7={state.compact ? 'ellipsis' : 'ellipsis_circle'} aria-hidden="true" />
  </Link>
{/snippet}

<!-- Each linked note is an inset list of its own: a one-line Related card, a two-line Linked from card. -->
{#snippet links(items, glyph)}
  {#each items as { candidate, excerpt } (candidate.id)}
    <List inset strong class="nb-linked">
      <ListItem link="#" title={candidate.title} footer={excerpt} data-action="note" data-id={candidate.id} {@attach itemLink({}, excerpt)}>
        {#snippet media()}<Icon f7={glyph} aria-hidden="true" />{/snippet}
      </ListItem>
    </List>
  {/each}
{/snippet}

<section class="nb-pane nb-detail" aria-label="Note" data-testid="note-pane" inert={state.libraryOpen}>
  <Page pageContent={false}>
    <Navbar class={state.compact ? 'nc-centered' : ''} outline={!state.compact} left={state.compact ? back : undefined}
      title={state.compact || !barText ? undefined : barTitle} right={note && !showingGraph ? actions : undefined}>
      {#if state.compact && barText}{@render barTitle()}{/if}
    </Navbar>
    <PageContent id="detail" class="nb-fill">
      {#if !showingGraph && !note && state.conflict !== 'deleted'}
        {#if state.notes.length}
          <EmptyState data-testid="empty-state" glyph="doc_text" title="No Note Open" message="Pick a note, or start one with New Note." heading="h2" />
        {/if}
      {:else}
      <div class="nb-reader" class:writing={editing}>
        {#if !showingGraph && (note || state.conflict === 'deleted')}
          <div class="nb-reader-controls">
            {#if state.error || state.conflict}
              <Block strong inset id="editor-notice" class="nb-callout" data-tone={state.conflict ? 'orange' : 'red'} role="status">
                {#if state.conflict === 'deleted'}
                  <p>This note was deleted somewhere else. Your draft is still here.</p>
                  <p class="nb-actions">
                    <span><Button type="button" fill round small data-action="rescue">Save as New Note</Button></span>
                    <span><Button type="button" tonal round small data-action="discard">Discard</Button></span>
                  </p>
                {:else if state.conflict}
                  <p>This note changed somewhere else.</p>
                  <p class="nb-actions">
                    <span><Button type="button" fill round small data-action="keep">Keep Mine</Button></span>
                    <span><Button type="button" tonal round small data-action="theirs">Use Theirs</Button></span>
                  </p>
                {:else}
                  <p>{state.error}</p>
                {/if}
              </Block>
            {/if}
            <Segmented strong role="tablist" aria-label="Note mode" data-testid="note-mode">
              {#each ['Read', 'Write'] as mode (mode)}
                <Button type="button" role="tab" active={writing === (mode === 'Write')}
                  aria-selected={String(writing === (mode === 'Write'))} onclick={() => setMode(mode)}>{mode}</Button>
              {/each}
            </Segmented>
          </div>
        {/if}
        {#if showingGraph}
          {@html graph()}
        {:else if editing}
          <h1 class="nb-write-title" tabindex="-1">{note?.title ?? 'Note deleted'}</h1>
          <textarea id="draft" class="nb-draft" data-testid="draft" aria-label="Markdown text"
            placeholder="Write in Markdown. [[Another note]] links to it, #tag tags this one."
            spellcheck="true" value={state.draft} oninput={event => editDraft(event.currentTarget.value)}></textarea>
          <BlockFooter class="nb-editor-status">
            <span aria-live="polite">{state.saveStatus}</span>
            <span>{lines} {lines === 1 ? 'line' : 'lines'} · {state.draft.length.toLocaleString()} characters</span>
          </BlockFooter>
        {:else if note}
          <div class="nb-page">
            <h1 class="nb-note-title" tabindex="-1">{note.title}</h1>
            <p class="nb-changed">{timestamp(note.updated, true)}</p>
            {#if tags.length}
              <p class="nb-actions nb-tags">
                {#each tags as tag (tag)}
                  <span><Button type="button" small round tonal data-action="filter" data-value={'#' + tag}>#{tag}</Button></span>
                {/each}
              </p>
            {/if}
            <article class="nb-prose">
              {#if note.body}
                {@html readBody(note, tags)}
              {:else}
                <EmptyState data-testid="empty-state" glyph="square_pencil" title="Nothing Written" message="Choose Write to start the note." heading="h2" />
              {/if}
            </article>
            {#if related.length}
              <!-- The card's hairline between Related note and Linked from, on every width -->
              <section class="nb-section nb-related" aria-labelledby="related-notes-title" data-testid="related-notes">
                <BlockTitle medium><h2 class="nb-heading" id="related-notes-title">{related.length === 1 ? 'Related note' : 'Related notes'}</h2></BlockTitle>
                {@render links(related, 'link')}
              </section>
            {/if}
            <section class="nb-section" aria-labelledby="linked-from-title" data-testid="linked-from">
              <BlockTitle medium><h2 class="nb-heading" id="linked-from-title">Linked from</h2></BlockTitle>
              {#if backlinks.length}
                {@render links(backlinks, 'arrow_turn_down_right')}
              {:else}
                <BlockFooter>No other note links here yet.</BlockFooter>
              {/if}
            </section>
          </div>
        {/if}
      </div>
      {/if}
    </PageContent>
  </Page>
</section>
