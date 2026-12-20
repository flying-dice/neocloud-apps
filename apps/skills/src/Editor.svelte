<script lang="ts">
  import { isMain, isMarkdown, sizeLine, textError, withoutFrontMatter } from './model.ts';
  import { app, cancelEditor, editorChanged, saveEditor } from './store.svelte.ts';
  import Markdown from './Markdown.svelte';

  // The editor for one file: the whole window to write in, as Contacts' edit form takes it, with Cancel and Save in the
  // bar (decision 006). A Markdown file can be previewed as it will read (Write and Preview, under the bar). Its size is
  // at the foot, as Files counts a folder's items there, or why it can't be saved, in red. Cancel with changes asks
  // first; a refused save keeps every character and says why in an alert (App.svelte).
  // Shown only while there is an editor (App.svelte).
  const editor = $derived(app.editor!);
  const file = $derived({ path: editor.path });
  const main = $derived(isMain(file));
  const problem = $derived(textError(editor.text, main));
  const segments = [{ title: 'Write' }, { title: 'Preview' }];

  const changed = (event: Event) => { editor.mode = (event.currentTarget as HTMLElement & { selectedSegmentIndex: number }).selectedSegmentIndex === 1 ? 'preview' : 'write'; };
  // Escape on a hardware keyboard does what Cancel does (story 006).
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !app.alert) { event.preventDefault(); cancelEditor(); } };
</script>

<svelte:window onkeydown={escape} />

<!-- With changes nothing behind it can be tapped, and no gesture throws them away. -->
<nc-sheet presented={!editor.closing || undefined} modal-presentation-style="fullScreen" data-testid="editor"
  is-modal-in-presentation={editorChanged() || undefined} ondidAttemptToDismiss={cancelEditor} ondidDismiss={() => (app.editor = null)}>
  <nc-stack>
    <nc-screen title={editor.path} ground="plain">
      <nc-bar-item system-item="cancel" placement="leading" data-testid="editor-cancel" onclick={cancelEditor}></nc-bar-item>
      <nc-bar-item title="Save" prominent data-testid="editor-save" onclick={saveEditor}
        disabled={(!editorChanged() || !!problem || editor.saving) || undefined}></nc-bar-item>
      <div class="fill">
        {#if isMarkdown(file)}
          <nc-segmented-control class="mode" items={segments} selected-segment-index={editor.mode === 'preview' ? 1 : 0}
            aria-label="Mode" onvalueChanged={changed}></nc-segmented-control>
        {/if}
        {#if editor.mode === 'write' || !isMarkdown(file)}
          <textarea class="text" aria-label={editor.path} data-testid="editor-text" autocapitalize="off" autocomplete="off" spellcheck="false"
            bind:value={editor.text}></textarea>
        {:else}
          <div class="preview"><Markdown text={main ? withoutFrontMatter(editor.text) : editor.text} /></div>
        {/if}
        <p class={['size', !!problem && 'error']} role={problem ? 'alert' : undefined}>{problem ?? sizeLine(editor.text)}</p>
      </div>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  /* The space between the bar and the home indicator: the text takes what the mode switch and the size line leave. */
  .fill { display: flex; flex-direction: column; box-sizing: border-box;
    height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .mode { flex: none; margin: 10px 16px 8px; }
  /* Callout in SF Mono, as the prototype's TextEditor: its text 20 pt from the edges. */
  .text { flex: 1; min-height: 0; box-sizing: border-box; width: 100%; margin: 0; padding: 8px 20px; border: 0; outline: none; resize: none;
    background: transparent; font: 400 16px/21px ui-monospace, 'SF Mono', Menlo, monospace; color: var(--nc-color-label); caret-color: var(--nc-tint); }
  .preview { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: none; padding: 12px 20px; }
  .size { flex: none; margin: 0; padding: 8px 16px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); text-align: center; }
  .size.error { color: var(--nc-color-system-red); }
</style>
