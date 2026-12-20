<script lang="ts">
  /**
   * A row's content as Reminders lists a reminder and Notes a note: the title (up to `lines` lines, `bold` for a page's),
   * and beneath it in grey one line: `lead` (when it changed) then the `subtitle`. Put it in an `nc-row`: the shell's
   * subtitle cell keeps its title to one line, and an issue's title takes up to three.
   */
  interface Props { title: string; subtitle?: string; lead?: string; lines?: number; bold?: boolean }
  let { title, subtitle = '', lead = '', lines = 1, bold = false }: Props = $props();
</script>

<div class="two-lines">
  <div class="title" class:bold style:-webkit-line-clamp={lines} style:line-clamp={lines}>{title}</div>
  <div class="subtitle">{#if lead}<span class="lead">{lead}</span>{/if}{#if subtitle}<span class="rest">{subtitle}</span>{/if}</div>
</div>

<style>
  /* SwiftUI's VStack(spacing: 2) of the body title and the subheadline line, 2 pt more above and below than a row's
     own padding (`.padding(.vertical, 2)`). */
  .two-lines { display: flex; flex-direction: column; gap: 2px; width: 100%; min-width: 0; padding: var(--two-lines-padding, 12.66px) 0; box-sizing: border-box; }
  .title { font: var(--nc-font-body); line-height: 21px; color: var(--nc-color-label); overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical;
    overflow-wrap: anywhere; }
  .bold { font-weight: 600; }
  .subtitle { display: flex; gap: 6px; font: var(--nc-font-subheadline); line-height: 18px; color: var(--nc-color-secondary-label); min-width: 0; white-space: nowrap; }
  .lead { flex: none; }
  .rest { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
</style>
