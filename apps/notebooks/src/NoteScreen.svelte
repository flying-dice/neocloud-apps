<script lang="ts">
  import Markdown from './Markdown.svelte';
  import * as rules from './rules.ts';
  import { app, backlinks, draftBody, edit, finishWriting, linksChanging, locked, newNote, open, openSheet, placeTitle, rename,
    showTag, tagsOf, titleProblem, toggleBookmark, typed } from './store.svelte.ts';
  import type { Note } from './types.ts';

  // The note, on the white ground of a page of text (STYLE-GUIDE rule 10). It rests ready to read, as a Contacts card
  // does (decisions/003): when it last changed, centred, as iOS 18 Notes shows it; the title; its tags; the text
  // formatted; and the notes that link here. Edit writes it: the title at the top (renaming it, decisions/004) over the
  // Markdown in a fixed-width face, with whether it is kept where the date was. Done goes back to reading. While a save
  // is failing or a question waits, the person is held with the note (decisions/006): what would leave it is off, and
  // the status line says why.
  let { note }: { note?: Note } = $props();

  const held = $derived(locked());
  const blocked = $derived(app.save === 'failed' || !!app.conflict);
  const tags = $derived(note ? tagsOf(note) : []);
  const links = $derived(note ? backlinks(note) : []);
  const blank = $derived(!note?.body.trim());

  // Writing.
  const problem = $derived(note && app.draftTitle ? titleProblem(app.draftTitle, note.id) : null);
  const renaming = $derived(!!note && !!app.draftTitle && app.draftTitle.trim() !== note.title);
  const following = $derived(note && renaming ? linksChanging(note.id) : 0);
  const count = $derived([...draftBody()].length);
  const counted = $derived(count >= rules.WARN_BODY ? ` · ${count.toLocaleString('en-GB')} of ${rules.MAX_BODY.toLocaleString('en-GB')} characters` : '');
  const status = $derived(app.conflict ? { text: 'Not Saved. This note changed somewhere else. Choose whose text to keep before you leave it.', alert: true }
    : app.save === 'failed' ? { text: 'Not Saved. VOS didn’t answer. Keep typing to try again; you can leave this note once it’s saved.', alert: true }
    : app.save === 'saving' ? { text: 'Saving…' + counted, alert: false }
    : count > rules.MAX_BODY ? { text: `Not Saved. A note holds at most ${rules.MAX_BODY.toLocaleString('en-GB')} characters` + counted, alert: true }
    : { text: 'Saved' + counted, alert: false });

  // The back chevron is a large-scale symbol (the kit's nc-image-view types in packages/tooling lack symbol-scale).
  const largeScale: Record<string, string> = { 'symbol-scale': 'large' };

  let titleField: HTMLTextAreaElement | undefined = $state();
  let textField: HTMLTextAreaElement | undefined = $state();

  /** The title line, committed when the person leaves it: a valid new title renames the note. */
  function commitTitle() {
    if (!note) return;
    const title = app.draftTitle.trim();
    if (title && title !== note.title && !titleProblem(title, note.id)) void rename(note.id, title);
  }

  // New things open ready to use (STYLE-GUIDE rule 16): a new note with its title focused, one made with its title
  // with its text focused. Rename leads to the title line.
  let focusTitle = $state(0);
  $effect(() => {
    const field = app.fresh === note?.id && app.writing ? titleField : app.ready === note?.id && app.writing ? textField : focusTitle ? titleField : undefined;
    if (field && !field.matches(':focus')) requestAnimationFrame(() => field.focus());
  });
  function renameNow() {
    if (!note) return;
    if (!app.writing) edit();
    focusTitle++;
  }
  // The title line grows with a long title, as the prototype's vertical TextField does.
  const grow = (field: HTMLTextAreaElement) => {
    const fit = () => { field.style.height = 'auto'; if (field.scrollHeight) field.style.height = field.scrollHeight + 'px'; };
    void app.draftTitle;
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(field);
    field.addEventListener('input', fit);
    return () => { observer.disconnect(); field.removeEventListener('input', fit); };
  };
</script>

<nc-screen title="" ground="plain" data-screen="note" data-testid="note" hides-back-button={(held && app.compact) || undefined}>
  <!-- iPhone, held with the note: the back button stays where it was, chevron and all, but off (dimmed, as iOS 18 dims a
       disabled bar button), and the status line says why. The kit's back button can't be turned off, so this is drawn
       as it draws one: the chevron 8 pt from the edge, the title 6 pt after it. -->
  {#if held && app.compact}
    <nc-bar-item placement="leading" class="held-back" aria-label={placeTitle(app.place)} disabled>
      <nc-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" {...largeScale} tint-color="currentColor" aria-hidden="true"></nc-image-view>
      <span>{placeTitle(app.place)}</span>
    </nc-bar-item>
  {/if}
  <!-- iPad, as iPadOS Notes: expand to fill the window (hiding the notes), and collapse back (rule 19). -->
  {#if !app.compact && note}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} disabled={held || undefined} onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
  {/if}
  <!-- New Note is the outermost item (rules 4 and 20). Edit and Done take the same place, so the bar doesn't move. -->
  <nc-bar-item system-item="compose" aria-label="New Note" data-testid="note-compose" disabled={blocked || undefined} onclick={() => newNote()}></nc-bar-item>
  {#if note}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="note-more">
      <nc-action title={note.bookmarked ? 'Remove Bookmark' : 'Bookmark'} symbol="bookmark.fill" onselect={() => toggleBookmark(note.id)}></nc-action>
      <!-- Held with the note (stories/016): what would rename it or leave it is off. -->
      <nc-action title="Rename" symbol="pencil" disabled={held || undefined} onselect={renameNow}></nc-action>
      <nc-action title="Go to Note…" symbol="arrow.right.circle" disabled={held || undefined} onselect={() => openSheet({ kind: 'goto', query: '' })}></nc-action>
      <nc-action inline>
        <nc-action title="Delete Note" symbol="trash" destructive disabled={held || undefined} onselect={() => (app.asking = { kind: 'delete-note', id: note.id })}></nc-action>
      </nc-action>
    </nc-bar-item>
    {#if app.writing}
      <nc-bar-item system-item="done" prominent data-testid="done" disabled={blocked || undefined} onclick={() => finishWriting()}></nc-bar-item>
    {:else}
      <nc-bar-item title="Edit" data-testid="edit" onclick={edit}></nc-bar-item>
    {/if}
  {/if}

  {#if !note}
    <nc-content-unavailable-view class="centered" image="note.text" text="No Note Open" secondary-text="Choose a note, or tap the compose button to write one."></nc-content-unavailable-view>
  {:else if app.writing}
    <div class="page writer">
      <p class="status" class:alert={status.alert} role="status">{status.text}</p>
      <textarea class="title" rows="1" aria-label="Title" placeholder={note.title} value={app.draftTitle} bind:this={titleField} {@attach grow}
        oninput={(event) => (app.draftTitle = event.currentTarget.value.replace(/\n/g, ''))} onblur={commitTitle}
        onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); textField?.focus(); } }}></textarea>
      <!-- The title can't be used: one sentence says why, and nothing is renamed (stories/010). -->
      {#if problem}
        <p class="note-line alert">{problem}</p>
      {:else if renaming && following > 0}
        <p class="note-line">{following === 1 ? 'Links in 1 other note will follow the new title.' : `Links in ${following} other notes will follow the new title.`}</p>
      {/if}
      <textarea class="markdown" aria-label="Markdown" value={app.draft} bind:this={textField} spellcheck="true"
        oninput={(event) => typed(event.currentTarget.value)}></textarea>
    </div>
  {:else}
    <nc-content class="page reader">
      <p class="nc-meta center">{rules.edited(new Date(note.updated))}</p>
      <h1>{note.title}</h1>
      {#if tags.length}
        <div class="tags">
          {#each tags as tag (tag)}
            <button type="button" class="tag" aria-label={'Tag ' + tag} onclick={() => showTag(tag)}>#{tag}</button>
          {/each}
        </div>
      {/if}
      {#if blank}
        <nc-content-unavailable-view image="pencil" text="Nothing Written" secondary-text="Tap Edit to write this note in Markdown."></nc-content-unavailable-view>
      {:else}
        <div class="text"><Markdown {note} {held} /></div>
      {/if}
      <!-- The notes that link here, each with the line that mentions it (stories/005). -->
      <section class="linked" aria-labelledby="linked-from">
        <h2 id="linked-from">Linked From</h2>
        {#if !links.length}
          <p class="none">No other note links here. Write [[{note.title}]] in a note to link to this one.</p>
        {/if}
        {#each links as link (link.note.id)}
          <button type="button" class="link" aria-label={`${link.note.title}, ${link.line}`} disabled={held || undefined} onclick={() => open(link.note.id)}>
            <span class="link-title">{link.note.title}</span>
            <span class="link-line">{link.line}</span>
            <nc-image-view image="chevron.forward" tint-color="tertiaryLabel" symbol-weight="semibold" aria-hidden="true"></nc-image-view>
          </button>
        {/each}
      </section>
    </nc-content>
  {/if}
</nc-screen>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* The page: 20 pt from the edges, 8 pt under the bar, 12 pt between its parts (the prototype's VStack). */
  .reader { display: flex; flex-direction: column; gap: 12px; padding: 8px 20px 32px; }
  .reader > * { margin: 0; }
  .reader .nc-meta.center { margin: 0; font: var(--nc-font-caption1); letter-spacing: var(--nc-tracking-caption1); }
  h1 { font: var(--nc-font-title1-emphasized); letter-spacing: var(--nc-tracking-title1); }
  .tags { display: flex; flex-wrap: wrap; gap: 8px; }
  .tag { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 3px 10px; border: 0; border-radius: 999px;
    background: color-mix(in srgb, var(--nc-tint) 12%, transparent); color: var(--nc-tint); font: var(--nc-font-subheadline);
    letter-spacing: var(--nc-tracking-subheadline); cursor: pointer; }
  .text { padding-top: 6px; }
  .linked { display: flex; flex-direction: column; padding-top: 16px; }
  h2 { margin: 0; padding-bottom: 8px; border-bottom: 0.5px solid var(--nc-color-separator); font: var(--nc-font-footnote); font-weight: 600;
    letter-spacing: var(--nc-tracking-footnote); text-transform: uppercase; color: var(--nc-color-secondary-label); }
  .none { margin: 0; padding: 10px 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .link { display: grid; grid-template-columns: minmax(0, 1fr) auto; row-gap: 2px; column-gap: 8px; align-items: center; padding: 8px 0; border: 0;
    border-bottom: 0.5px solid var(--nc-color-separator); background: none; text-align: start; cursor: pointer; color: inherit; font: inherit; }
  .link-title { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Two lines at most, wrapping short of the chevron as the prototype's does. */
  .link-line { grid-row: 2; max-width: 78%; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label);
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
  .link nc-image-view { grid-column: 2; grid-row: 1 / 3; width: 8px; height: 13px; }
  .link:disabled { cursor: default; opacity: 0.45; }

  /* Writing: the status where the date was, the title line, then the Markdown filling the page. */
  .writer { display: flex; flex-direction: column; gap: 6px; box-sizing: border-box; padding: 8px 20px 0;
    min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .writer > p { margin: 0; }
  .status { text-align: center; font: var(--nc-font-caption1); letter-spacing: var(--nc-tracking-caption1); color: var(--nc-color-secondary-label); }
  .held-back nc-image-view { color: inherit; margin-inline-start: calc(var(--nc-m-back-indicator-leading) - var(--nc-m-navigation-bar-edge-inset)); }
  .held-back span { margin-inline-start: var(--nc-m-back-indicator-title-spacing); font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); }
  .alert { color: var(--nc-color-system-red); }
  .note-line { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-secondary-label); }
  .note-line.alert { color: var(--nc-color-system-red); }
  textarea { display: block; box-sizing: border-box; width: 100%; margin: 0; padding: 0; border: 0; outline: none; resize: none; background: transparent;
    color: var(--nc-color-label); }
  textarea::placeholder { color: var(--nc-color-placeholder-text, var(--nc-color-tertiary-label)); }
  .title { overflow: hidden; min-height: 34px; font: var(--nc-font-title1-emphasized); letter-spacing: var(--nc-tracking-title1); }
  .markdown { flex: 1; width: calc(100% + 10px); margin: 0 -5px; padding: 0 5px 8px; font: var(--nc-font-body); letter-spacing: 0;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace; overscroll-behavior: none; }
</style>
