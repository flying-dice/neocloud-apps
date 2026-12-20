<script lang="ts">
  /**
   * The last reading failed: the person is told where the readings are, the last reading stays, and they can try again
   * (story 013). A row of its own, not a passing banner (rule 18); the shell has no notice row, so this is the app's.
   */
  import { attrs } from '@neocloud/kit/patterns/attrs.js';
  import { refresh } from './store.svelte.ts';
</script>

<nc-row selectable="false" aria-label="This machine couldn’t be measured. Showing the last reading.">
  <span class="notice">
    <nc-image-view image="exclamationmark.triangle.fill" tint-color="systemOrange" point-size="20" aria-hidden="true"></nc-image-view>
    <span class="words"><strong>This machine couldn’t be measured.</strong><span>Showing the last reading.</span></span>
    <nc-button {@attach attrs({ configuration: 'gray' })} button-size="small" title="Try Again" onprimaryActionTriggered={refresh}></nc-button>
  </span>
</nc-row>

<style>
  .notice { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; column-gap: 12px; width: 100%; padding: 14px 0 12px; }
  nc-image-view { width: 22px; height: 20px; margin-inline-start: 2px; }
  .words { display: grid; gap: 2px; font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
  strong { font: var(--nc-font-subheadline); font-weight: 600; line-height: 20px; color: var(--nc-color-label); }
</style>
