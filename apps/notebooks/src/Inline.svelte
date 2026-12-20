<script lang="ts">
  import Inline from './Inline.svelte';
  import { follow, noteTitled, showTag } from './store.svelte.ts';
  import type { Inline as Run } from './rules.ts';

  /** A line's inline Markdown (rules.inline): [[links]] go to notes, dotted underneath when the note doesn't exist yet
   *  (stories/004); #tags to their notes; web links open in the browser, never in the app (stories/003). */
  let { runs }: { runs: Run[] } = $props();
  const go = (event: MouseEvent, action: () => void) => { event.preventDefault(); action(); };
</script>

{#each runs as run, index (index)}
  {#if run.kind === 'text'}{run.text}{:else if run.kind === 'strong'}<strong><Inline runs={run.children} /></strong>{:else if run.kind === 'em'}<em><Inline runs={run.children} /></em>{:else if run.kind === 'strike'}<span class="strike"><Inline runs={run.children} /></span>{:else if run.kind === 'mark'}<mark><Inline runs={run.children} /></mark>{:else if run.kind === 'code'}<code>{run.text}</code>{:else if run.kind === 'note'}<a href={'#' + encodeURIComponent(run.title)} class:missing={!noteTitled(run.title)} onclick={event => go(event, () => follow(run.title))}>{run.text}</a>{:else if run.kind === 'tag'}<a href={'#' + encodeURIComponent(run.text)} onclick={event => go(event, () => showTag(run.tag))}>{run.text}</a>{:else if run.kind === 'web'}<a href={run.href} target="_blank" rel="noopener noreferrer"><Inline runs={run.children} /></a>{/if}
{/each}

<style>
  a { color: var(--nc-tint); text-decoration: none; }
  /* A note that doesn't exist yet: dotted underneath, not fainter (at 55 % the tint measured 2.1:1 on white). */
  a.missing { text-decoration: underline dotted; text-underline-offset: 3px; }
  code { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 0.9em; }
  .strike { text-decoration: line-through; }
  mark { color: inherit; background: color-mix(in srgb, #ffcc00 35%, transparent); }
</style>
