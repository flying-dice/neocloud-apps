<script lang="ts">
  /**
   * A long value the person may want elsewhere (a command, an executable): monospaced, wrapping after each slash as iOS
   * wraps a path, selectable, and copied from the context menu (story 005). "Not reported" when the node gave none.
   */
  import { pathParts } from './model.ts';
  let { text }: { text: string | null | undefined } = $props();
</script>

{#if text}
  <span class="path">{#each pathParts(text) as part, index (index)}{part}<wbr />{/each}</span>
{:else}
  <span class="missing">Not reported</span>
{/if}

<style>
  .path { display: block; padding: 11px 0; font: var(--nc-font-callout); font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    line-height: 20.5px; color: var(--nc-color-label); overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
  .missing { display: block; padding: 11px 0; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
</style>
