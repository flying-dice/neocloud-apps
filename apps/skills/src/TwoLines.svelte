<script lang="ts">
  /**
   * A skill's row content as the prototype's list draws it (rule 11): its name in body type over one line of grey
   * subheadline, each cut short to its line. Custom content, so its row's separator starts at the row's margin, which
   * is where the name starts.
   */
  let { title, subtitle }: { title: string; subtitle: string } = $props();
</script>

<span class="two-lines">
  <span class="title">{title}</span>
  <span class="subtitle">{subtitle}</span>
</span>

<style>
  /* The prototype's row: 13 pt above and below, the title's 22 pt line over the subtitle's 18, 2 pt apart (66 pt). */
  .two-lines { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; min-width: 0; width: 100%; padding: 12px 0; }
  .title, .subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); }
  .subtitle { font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
</style>
