<script lang="ts">
  // A section's footer (in the section's `footer` slot): its problem in red once there is one, as iOS shows a field's
  // problem, or else what the section explains.
  let { problem, note }: { problem?: string | null; note?: string | null } = $props();
</script>

{#if problem}<p class="problem" role="alert">{problem}</p>{:else if note}<p>{note}</p>{/if}

<style>
  /* 6 pt above the text, as a grouped footer; the next section starts 29 pt below its last line, as the prototype's
     does, where the list's own gap between sections is 35. */
  p { margin: 0 0 -6px; padding: 6px 0 0; font: var(--nc-font-footnote); line-height: 16px; color: var(--nc-color-secondary-label); }
  .problem { color: var(--nc-color-system-red); }
</style>
