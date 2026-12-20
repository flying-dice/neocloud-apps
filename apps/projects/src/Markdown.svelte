<script lang="ts">
  import { blocks, inline } from './model.ts';

  /**
   * A page's Markdown, read as the prototype reads it (MarkdownView.swift): headings, paragraphs with emphasis, code and
   * links, bullet lists and code blocks. Prose wraps wherever it must, a long word or address included; a code block
   * keeps its lines and scrolls sideways inside its own box, so the page never scrolls sideways (story 011). Raw HTML in
   * the text is shown as text, never run.
   */
  let { text }: { text: string } = $props();
  const parts = $derived(blocks(text));
</script>

<div class="markdown">
  {#each parts as block, index (index)}
    {#if block.kind === 'heading'}
      <p class="heading" class:big={block.level === 1} role="heading" aria-level={block.level + 1}>{@html inline(block.text)}</p>
    {:else if block.kind === 'paragraph'}
      <p>{@html inline(block.text)}</p>
    {:else if block.kind === 'bullets'}
      <ul>
        {#each block.items as item, n (n)}
          <li><span class="bullet">•</span><span>{@html inline(item)}</span></li>
        {/each}
      </ul>
    {:else}
      <div class="code"><pre>{block.text}</pre></div>
    {/if}
  {/each}
</div>

<style>
  /* SwiftUI's VStack(spacing: 12) of the blocks; body text on 21 pt lines, as SwiftUI sets 17 pt type. */
  .markdown { display: flex; flex-direction: column; gap: 12px; font: var(--nc-font-body); line-height: 21px; color: var(--nc-color-label);
    overflow-wrap: anywhere; min-width: 0; }
  p, ul { margin: 0; padding: 0; }
  /* SwiftUI's Text: 20.33 pt for one line of body type, 21.83 for each line after it. */
  p, li { line-height: 21.83px; margin-block: -0.75px; }
  .heading { padding-top: 6px; font: var(--nc-font-headline); line-height: 21.83px; }
  .big { font: var(--nc-font-title3); font-weight: 700; line-height: 25px; }
  ul { list-style: none; display: flex; flex-direction: column; gap: 6px; }
  li { display: flex; gap: 8px; align-items: baseline; }
  .bullet { flex: none; }
  .markdown :global(code) { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 1em; }
  .markdown :global(a) { color: var(--nc-tint, var(--nc-color-system-blue)); }
  .code { overflow-x: auto; overscroll-behavior: none; border-radius: 8px; background: var(--nc-color-secondary-system-background); scrollbar-width: none; }
  .code::-webkit-scrollbar { display: none; }
  pre { margin: 0; padding: 12px; width: max-content; font: var(--nc-font-callout); font-family: ui-monospace, 'SF Mono', Menlo, monospace; line-height: 19px; white-space: pre; }
</style>
