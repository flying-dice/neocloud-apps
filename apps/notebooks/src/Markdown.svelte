<script lang="ts">
  import Inline from './Inline.svelte';
  import { blocks, inline, plain } from './rules.ts';
  import { toggleTask } from './store.svelte.ts';
  import type { Note } from './types.ts';

  // A note's Markdown, formatted (stories/003): headings, paragraphs, nested lists, tasks that tick (stories/015),
  // quotes, fenced code and tables that scroll sideways in their own box, rules, and the inline marks (Inline.svelte).
  let { note, held = false }: { note: Note; held?: boolean } = $props();
  const parts = $derived(blocks(note));
</script>

<div class="markdown">
  {#each parts as block, index (index)}
    {#if block.kind === 'heading'}
      <p class={'heading h' + Math.min(block.level, 3)} role="heading" aria-level={block.level}><Inline runs={inline(block.text)} /></p>
    {:else if block.kind === 'paragraph'}
      <p class="paragraph"><Inline runs={inline(block.text)} /></p>
    {:else if block.kind === 'bullet'}
      <div class="item" style:--depth={block.depth}><span class="mark" aria-hidden="true">•</span><span class="text"><Inline runs={inline(block.text)} /></span></div>
    {:else if block.kind === 'numbered'}
      <div class="item" style:--depth={block.depth}><span class="mark number">{block.number}</span><span class="text"><Inline runs={inline(block.text)} /></span></div>
    {:else if block.kind === 'task'}
      <!-- A task ticks where it is, as Reminders' circles do, and reads as done or not done with its words. -->
      <div class="item task" class:done={block.done} style:--depth={block.depth}>
        <button type="button" class="tick" role="checkbox" aria-checked={block.done} aria-label={plain(block.text)} disabled={held || undefined}
          onclick={() => toggleTask(note.id, block.line)}>
          <nc-image-view image={block.done ? 'checkmark.circle.fill' : 'circle'} tint-color={block.done ? 'tintColor' : 'secondaryLabel'} point-size="20" aria-hidden="true"></nc-image-view>
        </button>
        <span class="text"><Inline runs={inline(block.text)} /></span>
      </div>
    {:else if block.kind === 'quote'}
      <p class="quote"><Inline runs={inline(block.text)} /></p>
    {:else if block.kind === 'code'}
      <div class="box code"><pre>{block.text}</pre></div>
    {:else if block.kind === 'table'}
      <div class="box table">
        <table><tbody>
          {#each block.rows as row, r (r)}
            <tr class:first={r === 0}>{#each row as cell, c (c)}<td><Inline runs={inline(cell)} /></td>{/each}</tr>
          {/each}
        </tbody></table>
      </div>
    {:else if block.kind === 'rule'}
      <hr />
    {/if}
  {/each}
</div>

<style>
  /* 10 pt between blocks, as the prototype's VStack. */
  .markdown { display: flex; flex-direction: column; gap: 10px; font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  /* The prototype's line heights: body text 21.33 pt a line when it wraps, a heading 24 pt, a task's line 22.67 pt. */
  p { margin: 0; white-space: pre-line; line-height: 21.33px; }
  .heading { padding-top: 6px; }
  .h1 { font: var(--nc-font-title2-emphasized); letter-spacing: var(--nc-tracking-title2); }
  .h2 { font: var(--nc-font-title3-emphasized); letter-spacing: var(--nc-tracking-title3); line-height: 24px; }
  .h3 { font: var(--nc-font-headline); letter-spacing: var(--nc-tracking-headline); }
  .item { display: flex; align-items: baseline; gap: 8px; padding-inline-start: calc(var(--depth) * 20px); }
  .text { flex: 1; min-width: 0; }
  .number { font-variant-numeric: tabular-nums; }
  .task { gap: 11px; align-items: center; min-height: 22.67px; }
  .task.done .text { color: var(--nc-color-secondary-label); }
  .tick { display: grid; place-items: center; flex: none; width: 20px; height: 20px; margin: 0 0 0 2px; padding: 0; border: 0; background: none; cursor: pointer; }
  .tick nc-image-view { width: 20px; height: 20px; }
  .tick:focus-visible { outline: 2px solid var(--nc-tint); border-radius: 50%; }
  .quote { position: relative; padding-inline-start: 12px; color: var(--nc-color-secondary-label); }
  .quote::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 3px; border-radius: 1.5px; background: var(--nc-color-tertiary-label); }
  .box { overflow-x: auto; overscroll-behavior: none; scrollbar-width: none; border-radius: 10px; }
  .code { background: var(--nc-color-secondary-system-background); }
  pre { margin: 0; padding: 12px; width: max-content; font: var(--nc-font-footnote); line-height: 16px; font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
  /* The outline is drawn over the box, as the prototype's stroked overlay: it takes no room. */
  .table { box-shadow: inset 0 0 0 0.5px var(--nc-color-separator); }
  table { border-collapse: collapse; margin: 12px; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); white-space: nowrap; }
  td { padding: 4px 16px 4px 0; text-align: start; }
  td:last-child { padding-inline-end: 0; }
  tr:first-child td { padding-top: 0; font-weight: 600; padding-bottom: 8px; border-bottom: 0.5px solid var(--nc-color-separator); }
  tr:nth-child(2) td { padding-top: 8px; }
  tr:last-child td { padding-bottom: 0; }
  hr { width: 100%; margin: 6px 0; border: 0; border-top: 0.5px solid var(--nc-color-separator); }
</style>
