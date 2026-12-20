<script lang="ts">
  import { isMain, isMarkdown, withoutFrontMatter } from './model.ts';
  import { app, copyFile, editFile, modeOf, openFile, openForm, setMode } from './store.svelte.ts';
  import ExpandButton from './ExpandButton.svelte';
  import Markdown from './Markdown.svelte';
  import SourceView from './SourceView.svelte';

  // One file of the skill, to read: a page of text on the white ground (rule 10). A Markdown file reads rendered
  // (Preview) or as its exact text (Source), chosen in ⋯ as Files chooses how a folder is shown; any other file is its
  // source. Nothing here can be typed into: Edit opens the editor.
  const file = $derived(openFile());
  const mode = $derived(file ? modeOf(file) : 'source');
</script>

{#if file && app.skill}
  {@const skill = app.skill}
  <nc-screen title={file.path} ground="plain" left-items-supplement-back-button data-screen="file" data-testid="file">
    <!-- The page's primary action, outermost (rule 4); ⋯ beside it. -->
    <nc-bar-item title="Edit" data-testid="edit" onclick={() => editFile(file)}></nc-bar-item>
    <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="file-more">
      {#if isMarkdown(file)}
        <!-- How the file reads, as Files' ⋯ chooses Icons or List: one of two, ticked. -->
        <nc-action title="View As" single inline>
          <nc-action title="Preview" symbol="doc.richtext" checked={mode === 'preview' || undefined} onselect={() => setMode(file, 'preview')}></nc-action>
          <nc-action title="Source" symbol="chevron.left.forwardslash.chevron.right" checked={mode === 'source' || undefined} onselect={() => setMode(file, 'source')}></nc-action>
        </nc-action>
      {/if}
      <nc-action inline>
        <!-- Copies the whole text, front matter included. No toast (rule 18): the pasteboard is the result. -->
        <nc-action title="Copy" symbol="doc.on.doc" onselect={() => copyFile(file)}></nc-action>
        {#if !isMain(file)}
          <nc-action title="Rename File" symbol="pencil" onselect={() => openForm({ kind: 'rename-file', skill: skill.id, file: file.id })}></nc-action>
        {/if}
      </nc-action>
      {#if !isMain(file)}
        <nc-action inline>
          <nc-action title="Delete File" symbol="trash" destructive
            onselect={() => (app.alert = { kind: 'delete-file', skill: skill.id, file: file.id, path: file.path })}></nc-action>
        </nc-action>
      {/if}
    </nc-bar-item>
    {#if !app.compact}<ExpandButton />{/if}

    <div class="page">
      {#if mode === 'preview'}
        <!-- SKILL.md's front matter is its details, shown with the skill: Preview renders the text after it. -->
        <Markdown text={isMain(file) ? withoutFrontMatter(file.text) : file.text} />
      {:else}
        <SourceView text={file.text} />
      {/if}
    </div>
  </nc-screen>
{/if}

<style>
  .page { padding: 16px 20px; }
</style>
