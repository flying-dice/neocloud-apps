<script lang="ts">
  /**
   * A note as iOS 18 Notes lists one: the title in bold, and beneath it in grey the time it changed and the start of its
   * text, each one line. Put it in an `nc-row`. `held` greys it, as a disabled row in Settings (decisions/006).
   */
  interface Props { title: string; time: string; line: string; held?: boolean }
  let { title, time, line, held = false }: Props = $props();
</script>

<span class="note" class:held>
  <span class="title">{title}</span>
  <span class="line"><span class="time">{time}</span><span class="text">{line || 'No additional text'}</span></span>
</span>

<style>
  /* 13 pt above the title and below the line (a 66 pt row, measured on iOS 18); 2 pt between the two. */
  .note { display: grid; row-gap: 2px; width: 100%; min-width: 0; padding: 13px 0; }
  .title { font: var(--nc-font-headline); letter-spacing: var(--nc-tracking-headline); color: var(--nc-color-label);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line { display: flex; gap: 6px; min-width: 0; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); white-space: nowrap; }
  .time { flex: none; color: color-mix(in srgb, var(--nc-color-label) 80%, transparent); }
  .text { overflow: hidden; text-overflow: ellipsis; color: var(--nc-color-secondary-label); }
  .held .title, .held .time, .held .text { color: var(--nc-color-tertiary-label); }
</style>
