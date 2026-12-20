<script lang="ts">
  /**
   * One program in the list: its name over its PID and user, its CPU over its memory at the trailing edge (rule 11: the
   * title over a grey second line), and on a phone the chevron that says it opens. Put it in an `nc-row`. The shell's
   * rows have one trailing value; the prototype's row has two lines on each side.
   */
  import { bytes, cpuText, displayName, finite, memoryBytes } from './model.ts';
  import { app } from './store.svelte.ts';
  import type { ProcessRow } from './types.ts';

  let { proc, chevron = false }: { proc: ProcessRow; chevron?: boolean } = $props();
  const quit = $derived(!!app.quit[proc.id]);
  const memory = $derived(memoryBytes(proc));
</script>

<span class="process">
  <span class="name">{displayName(proc)}</span>
  <span class="cpu" class:none={!finite(proc.cpu_percent)}>{quit ? '0%' : cpuText(proc)}</span>
  {#if chevron}<nc-image-view image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}
  <span class="who">{quit ? 'Has Quit' : `PID ${proc.pid} · ${proc.user || 'Unknown user'}`}</span>
  <span class="memory">{memory == null ? 'Not reported' : bytes(memory)}</span>
</span>

<style>
  /* 13 pt above the name and below the second line (66.33 pt rows, the prototype's). */
  .process { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-rows: auto auto; column-gap: 8px; row-gap: 2px;
    align-items: baseline; width: 100%; padding: 13.08px 0; font-variant-numeric: tabular-nums; }
  .name { font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who { grid-column: 1; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cpu { grid-column: 2; justify-self: end; font: var(--nc-font-body); color: var(--nc-color-label); white-space: nowrap; }
  .cpu.none { color: var(--nc-color-secondary-label); }
  .memory { grid-column: 2; justify-self: end; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); white-space: nowrap; }
  nc-image-view { grid-column: 3; grid-row: 1 / 3; align-self: center; width: 8px; height: 13px; margin-inline-start: 2px; }
</style>
