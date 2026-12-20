<script lang="ts">
  /** A figure with its bar beneath, as Settings' storage bar: a read-only row of a part's page (story 012). */
  let { title, value, fraction, color }: { title: string; value: string; fraction: number; color: string } = $props();
</script>

<nc-row selectable="false">
  <span class="usage">
    <span class="line" aria-label={`${title}, ${value}`}><span class="title">{title}</span><span class="value">{value}</span></span>
    <nc-progress-view class="bar" progress={Math.min(Math.max(fraction, 0), 1)} progress-tint-color={color} aria-label={title}></nc-progress-view>
  </span>
</nc-row>

<style>
  /* 14 pt above the figure, 5 to the bar, 15.33 below it (60.33 pt rows, the prototype's). */
  .usage { display: grid; row-gap: 5px; width: 100%; padding: 14px 0 15.33px; font-variant-numeric: tabular-nums; }
  .line { display: flex; justify-content: space-between; gap: 8px; }
  .title { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); }
  .value { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-secondary-label); }
</style>
