<script lang="ts">
  import { folderName, longDate, usage, LIMIT, length } from './model.ts';
  import { app, compose, moveTo, recover, retry, save, shownText, togglePin, trash, type } from './store.svelte.ts';
  import type { Note } from './types.ts';

  // The note: its text on the white page (rule 10), editable, with where it is filed and when it was edited above it; a
  // deleted note reads but doesn't change, with Delete Now and Recover (Files' Recently Deleted). The bar is the same
  // typing or not: ⋯ then compose, outermost (decision 009). On iPad the expand button leads it (story 015).
  let { note, top = false }: { note: Note; top?: boolean } = $props();

  const text = $derived(shownText());
  const used = $derived(note.deleted === null ? usage(text) : null);
  const full = $derived(length(text) >= LIMIT);

  function typed(event: Event & { currentTarget: HTMLTextAreaElement }) {
    const field = event.currentTarget;
    const kept = type(field.value);
    // Text beyond the limit isn't kept: the field shows what is.
    if (kept !== field.value) { const at = Math.min(field.selectionStart, kept.length); field.value = kept; field.setSelectionRange(at, at); }
  }
</script>

{#snippet composeButton()}
  <!-- Compose: outermost at the trailing edge (rules 4 and 20); dimmed among the deleted (decision 007). -->
  <nc-bar-item system-item="compose" aria-label="New Note" data-testid={top ? 'compose' : undefined}
    disabled={app.place === 'deleted' || undefined} onclick={compose}></nc-bar-item>
{/snippet}

{#snippet expandButton()}
  {#if !app.compact}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
  {/if}
{/snippet}

{#if note.deleted === null}
  <nc-screen title="" ground="plain" data-screen="note" data-testid="note">
    {@render expandButton()}
    {@render composeButton()}
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="note-more">
      <nc-action title={note.pinned ? 'Unpin Note' : 'Pin Note'} symbol={note.pinned ? 'pin.slash' : 'pin'} onselect={() => togglePin(note.id)}></nc-action>
      <!-- Every folder, the note's own ticked with a trailing checkmark, as the prototype draws it (story 006). -->
      <nc-action title="Move to Folder" symbol="folder">
        {#each app.folders as folder (folder.id)}
          <nc-action title={folder.name} symbol={folder.id === note.folder ? 'checkmark' : undefined} onselect={() => moveTo(note.id, folder.id)}></nc-action>
        {/each}
      </nc-action>
      <nc-action inline>
        <nc-action title="Delete" symbol="trash" destructive onselect={() => trash(note.id)}></nc-action>
      </nc-action>
    </nc-bar-item>

    <div class="page">
      <!-- Above the text: its folder and when it was edited; after a failed save, the failure and Try Again, in red, in
           the same place (decision 005); from 19,000 characters, how much of the limit it uses. -->
      {#if app.saveFailed}
        <p class="meta failed" role="status">
          <nc-image-view image="exclamationmark.triangle.fill" point-size="12" tint-color="systemRed" aria-label="Warning"></nc-image-view>
          <span>Not saved. Your text is still here.</span>
          <button type="button" data-testid="save-retry" onclick={() => retry()}>Try Again</button>
        </p>
      {:else}
        <p class="meta">{folderName(note.folder, app.folders)} · {longDate(note.edited)}</p>
      {/if}
      {#if used}<p class="meta" class:full>{used}</p>{/if}
      <!-- One plain text; its first line is its title (decision 002). A new note opens ready to type (rule 16). -->
      <!-- svelte-ignore a11y_autofocus -->
      <textarea aria-label="Note" value={text} autofocus={!note.text || undefined} spellcheck="true"
        oninput={typed} onblur={() => void save()}></textarea>
    </div>
  </nc-screen>
{:else}
  <nc-screen title="" ground="plain" data-screen="note" data-testid="note">
    {@render expandButton()}
    {#if !app.compact}{@render composeButton()}{/if}
    <!-- Left to right: Delete Now, then Recover, the primary action (on iPad compose stays outermost, dimmed). -->
    <nc-bar-item title="Recover" data-testid="recover" onclick={() => recover(note.id)}></nc-bar-item>
    <nc-bar-item image="trash" aria-label="Delete Now" data-testid="delete-now" onclick={() => (app.alert = { kind: 'delete-forever', id: note.id })}></nc-bar-item>
    <div class="page deleted">
      <p class="meta">Deleted {longDate(note.deleted)}</p>
      <p class="meta">Edited {longDate(note.edited)}</p>
      <p class="text">{note.text}</p>
    </div>
  </nc-screen>
{/if}

<style>
  /* The page the screen shows, the text filling what the bar and the home indicator leave, scrolling inside itself as
     a text view does, so the bar never changes and the page never overscrolls (rules 1, 16). */
  .page { box-sizing: border-box; display: flex; flex-direction: column; padding: 8px 16px 0;
    height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .page.deleted { height: auto; min-height: 0; padding-bottom: 32px; }
  .meta { margin: 0; font: var(--nc-font-footnote); line-height: 16px; color: var(--nc-color-secondary-label); text-align: center;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta + .meta { margin-top: 4px; }
  .meta.full, .meta.failed { color: var(--nc-color-system-red, #ff3b30); }
  .meta.failed { display: flex; justify-content: center; align-items: center; gap: 6px; }
  .meta.failed nc-image-view { flex: none; }
  .meta.failed button { all: unset; font-weight: 600; cursor: pointer; }
  .meta.failed button:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; border-radius: 4px; }
  /* As a UITextView: its text 8 pt below its top. */
  textarea { flex: 1; display: block; box-sizing: border-box; width: 100%; min-height: 0; margin: 0; padding: 8px 0 16px; border: 0; outline: none;
    resize: none; background: transparent; color: var(--nc-color-label); font: var(--nc-font-body); caret-color: var(--nc-tint); overflow: auto; }
  .text { margin: 12px 0 0; font: var(--nc-font-body); color: var(--nc-color-label); white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
</style>
