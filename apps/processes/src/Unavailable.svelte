<script lang="ts">
  // No reading has ever succeeded (stories 013 and 017): say so, and offer to try again. Centred in the space under the
  // search field, or the whole screen where there is none.
  import { app, refresh } from './store.svelte.ts';
  let { search = true }: { search?: boolean } = $props();
</script>

<nc-content-unavailable-view class="centered" class:search image="exclamationmark.triangle" text="Readings Unavailable"
  secondary-text={app.problem ?? 'The node didn’t answer. Check your connection, then try again.'} button-title="Try Again" button-style="gray"
  onbuttonTapped={refresh}></nc-content-unavailable-view>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  .centered.search { min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
</style>
