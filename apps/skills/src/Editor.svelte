<script>
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { isMarkdown, renderMarkdown, stripFront } from './skill.js';
  import { app, canSave, cancelEdit, editorStatus, isRoot, save } from './skills.svelte.js';
  import { pressable } from './elements.js';
  import BarVerb from './BarVerb.svelte';
  import ModeSwitch from './ModeSwitch.svelte';
  import { keepCaretInField } from './caret.js';

  // The prototype's full-screen editor (decision 004), kept drawn until its Popup has closed.
  let editor = $state(null);
  $effect(() => {
    if (app.editor && editor !== app.editor) editor = app.editor;
  });
  const open = $derived(!!editor && app.editor === editor);
  let blocked = $derived(!editor || !canSave(editor));

  function opened(popup) {
    if (app.editor === editor) popup.el.querySelector('textarea')?.focus({ preventScroll: true });
  }
  // Only Cancel, Escape and Save close the editor (Framework7's own Escape and swipe are off).
  function closed() {
    if (app.editor !== editor) editor = null;
  }

  // Escape asks before discarding a draft, as Cancel does; a question over the editor answers its own Escape.
  function key(event) {
    if (event.key !== 'Escape' || app.prompt) return;
    event.preventDefault();
    cancelEdit();
  }

  function send(event) {
    event?.preventDefault();
    if (!blocked) void save();
  }

  function write(event) {
    editor.draft = event.currentTarget.value;
    editor.error = '';
  }

  // The software keyboard: the editor fills what the keyboard leaves of the window (the visual viewport), so the text and
  // its caret stay above the keyboard while the field scrolls itself.
  let height = $state(null);
  let field = $state(null);
  $effect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const fit = () => {
      height = Math.round(viewport.height);
      // Once the editor has its new height, its text scrolls to the line being typed.
      requestAnimationFrame(() => { if (field) keepCaretInField(field); });
    };
    fit();
    viewport.addEventListener('resize', fit);
    return () => viewport.removeEventListener('resize', fit);
  });

</script>

<Popup tabletFullscreen opened={open} closeOnEscape={false} swipeToClose={false} onPopupOpened={opened} onPopupClosed={closed}
  onkeydown={key} class="skills-editor" style={height ? `--skills-editor-height: ${height}px` : ''} id="editor"
  role="dialog" aria-modal="true" aria-labelledby="editor-title" data-testid="skills-editor" inert={!!app.prompt}>
  <Page pageContent={false}>
    <Navbar class="skills-navbar">
      {#snippet left()}
        <Link {@attach pressable} data-testid="skills-editor-cancel" onClick={cancelEdit}>Cancel</Link>
      {/snippet}
      {#snippet title()}<h2 id="editor-title" class="skills-heading">{editor?.file.path ?? ''}</h2>{/snippet}
      {#snippet right()}
        <BarVerb label="Save" {blocked} onPress={send} data-testid="skills-editor-save" />
      {/snippet}
    </Navbar>
    {#if editor}
      <form class="skills-editor-form" onsubmit={send}>
        {#if isMarkdown(editor.file)}
          <ModeSwitch label="Editor mode" modes={['Write', 'Preview']} current={editor.mode} onChoose={mode => { editor.mode = mode; }} />
        {/if}
        {#if editor.error}<BlockFooter class="skills-error" role="alert">{editor.error}</BlockFooter>{/if}
        <textarea class="skills-draft skills-mono" bind:this={field} aria-label="File text" spellcheck="false" hidden={editor.mode === 'Preview'}
          readonly={editor.saving} value={editor.draft} oninput={write} data-testid="skills-editor-text"></textarea>
        {#if editor.mode === 'Preview'}
          <!-- The preview scrolls in its own box, so the keyboard can reach it. -->
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <article class="skills-prose skills-editor-preview" tabindex="0" aria-label="Preview">
            {@html renderMarkdown(isRoot(editor.file) ? stripFront(editor.draft) : editor.draft)}
          </article>
        {/if}
        <footer class="skills-editor-status" aria-live="polite" data-testid="skills-editor-status">{editorStatus(editor)}</footer>
      </form>
    {/if}
  </Page>
</Popup>
