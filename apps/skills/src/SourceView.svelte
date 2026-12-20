<script lang="ts">
  /** A file's exact text, each line numbered in a grey gutter. A long line wraps (a path or URL after a slash, as iOS
   *  wraps it) and keeps its number beside its first part; the numbers are left out for assistive technology. */
  let { text = '' }: { text: string } = $props();
  const lines = $derived((text.endsWith('\n') ? text.slice(0, -1) : text).split('\n'));
  // As the prototype: 9 pt a digit and 4 more, then 12 pt to the text.
  const gutter = $derived(String(lines.length).length * 9 + 4);
</script>

<div class="source" style:--gutter={gutter + 'px'}>
  {#each lines as line, index (index)}
    <div class="line"><span class="number" aria-hidden="true">{index + 1}</span><span class="text">{#if line}{#each line.split('/') as part, at (at)}{#if at}/<wbr>{/if}{part}{/each}{:else}{' '}{/if}</span></div>
  {/each}
</div>

<style>
  /* Footnote type in SF Mono, a line every 18 pt, a wrapped line's parts too (measured on the prototype). Its text
     wraps 12 pt short of the page's margin, as the prototype's does (41 characters to a line at 393 pt). */
  .source { display: grid; font: 400 13px/18px ui-monospace, 'SF Mono', Menlo, monospace; color: var(--nc-color-label); padding-inline-end: 12px; }
  .line { display: grid; grid-template-columns: var(--gutter) minmax(0, 1fr); column-gap: 12px; align-items: baseline; }
  .number { text-align: end; color: var(--nc-color-secondary-label); }
  .text { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
