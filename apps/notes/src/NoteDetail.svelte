<script>
  import EmptyState from './EmptyState.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import {
    app, back, bodyKey, fields, openAlert, openNoteMenu, placeTitle, recover, save, saveOnBlur, shown, sizeTitle, titleKey,
    titlePaste, typeFields, updateFields, limitText,
  } from './notes.svelte.js';
  import { keepCaretInView } from './caret.js';
  import { centredTitle } from './elements.js';
  import { editedLine, hhmm, isBlank, longDate, splitNote } from './note.js';

  let page;
  let note = $derived(app.note);
  let deleted = $derived(!!note && note.deleted !== null);
  let reading = $derived(deleted ? splitNote(note.text) : null);
  let stamp = $derived(!note ? '' : deleted
    ? 'Deleted ' + longDate(note.deleted) + ' at ' + hhmm(note.deleted) + ' · ' + editedLine(note.edited)
    : isBlank(shown()) ? '' : longDate(note.edited) + ' at ' + hhmm(note.edited));

  // The fields show the open note; typing changes the draft, so they are only written when the note changes under them.
  $effect(() => { void app.note; void app.draft; updateFields(); });
  // A newly opened note starts at its top.
  let opened;
  $effect(() => {
    const id = app.note?.id;
    if (id !== opened && page) page.scrollTop = 0;
    opened = id;
  });

  // The line being typed stays between the bar and the software keyboard: when the keyboard takes the bottom of the
  // window, and as the caret moves. After a resize the panes lay out again, so the line is placed again in the next frame.
  $effect(() => {
    const viewport = window.visualViewport ?? window;
    const keepTypingInView = () => {
      const field = document.activeElement;
      if (field === fields.title || field === fields.body) keepCaretInView(field);
    };
    const afterResize = () => { keepTypingInView(); requestAnimationFrame(keepTypingInView); };
    viewport.addEventListener('resize', afterResize);
    document.addEventListener('selectionchange', keepTypingInView);
    return () => {
      viewport.removeEventListener('resize', afterResize);
      document.removeEventListener('selectionchange', keepTypingInView);
    };
  });

  function input(event) {
    typeFields();
    sizeTitle();
    keepCaretInView(event.currentTarget);
  }
</script>

{#snippet backToList()}
  <Link iconOnly aria-label={'Back to ' + placeTitle()} data-testid="notes-back" tabindex="0" onClick={() => back()}>
    <Icon aria-hidden="true" f7="chevron_left" />
  </Link>
{/snippet}
{#snippet deletedActions()}
  <Link aria-label="Recover note" data-testid="notes-recover" tabindex="0" onClick={() => recover()}>Recover</Link>
  <Link color="red" aria-label="Delete note forever" data-testid="notes-forever" tabindex="0"
    onClick={() => openAlert('forever', note.id)}>Delete</Link>
{/snippet}
{#snippet noteActions()}
  <Link iconOnly aria-label="Note actions" aria-haspopup="menu" data-testid="notes-actions" tabindex="0"
    onClick={openNoteMenu}><Icon aria-hidden="true" f7="ellipsis" /></Link>
{/snippet}

<!-- Framework7's View keeps only its own props: the column around it carries the pane's name, test id and inertness. -->
<section id="note" class="notes-detail-view" aria-labelledby="detail-title" data-testid="notes-detail"
  inert={(!app.docked && app.foldersOpen) || (!app.wide && app.pane !== 'note')}
  {@attach centredTitle(() => [app.wide, note, deleted])}>
  <View>
    <Page pageContent={false}>
      <!-- Each bar button is drawn only while it applies: Framework7 draws an empty side of the bar as a blank glass
           button. -->
      <Navbar left={app.wide ? undefined : backToList} right={note ? (deleted ? deletedActions : noteActions) : undefined}>
        {#snippet title()}<h2 id="detail-title" class="notes-heading" tabindex="-1">Note</h2>{/snippet}
      </Navbar>
      <PageContent {@attach element => { page = element; }}>
        <div class="notes-page">
          {#if app.banner}
            <Block class="notes-banner" role="alert" data-testid="notes-banner">
              <p>{app.banner}</p>
              <Button type="button" tabindex="0" onClick={() => save()}>Try Saving Again</Button>
            </Block>
          {/if}
          {#if stamp}
            <BlockFooter class="notes-stamp" aria-label={deleted ? undefined : editedLine(note.edited)}>{stamp}</BlockFooter>
          {/if}
          {#if limitText()}<BlockFooter role="status">{limitText()}</BlockFooter>{/if}
          <div class="notes-text" hidden={!note || deleted}>
            <textarea bind:this={fields.title} class="notes-editor notes-title" rows="1" aria-label="Note title"
              placeholder="Start writing" spellcheck="true" onkeydown={titleKey} onpaste={titlePaste} oninput={input}
              onblur={saveOnBlur}></textarea>
            <textarea bind:this={fields.body} class="notes-editor notes-body" aria-label="Note text" spellcheck="true"
              onkeydown={bodyKey} oninput={input} onblur={saveOnBlur}></textarea>
          </div>
          {#if reading}
            <div class="notes-text">
              <h3 class="notes-editor notes-title">{reading[0]}</h3>
              <div class="notes-editor notes-body">{reading[1]}</div>
            </div>
          {/if}
          {#if !note && !app.loadFailed && !app.loading}
            <EmptyState glyph="doc_plaintext" title="No Note Selected" heading="h3"
            message="Pick a note, or start one." />
          {/if}
        </div>
      </PageContent>
    </Page>
  </View>
</section>
