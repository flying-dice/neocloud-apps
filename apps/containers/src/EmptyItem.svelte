<script lang="ts">
  import ItemBar from './ItemBar.svelte';
  import { PLACE_SYMBOL, holdsContainers, placeSymbol, placeTitle } from './model.ts';
  import { app } from './store.svelte.ts';

  // iPad: nothing open. A container place's empty panel carries the containers' symbol, in a stack as in All Containers.
  const place = $derived(app.place ?? 'all');
  const noun = $derived(holdsContainers(place) ? 'Container' : placeTitle(place).slice(0, -1));
</script>

<nc-screen title="" ground="grouped" data-screen="empty">
  <ItemBar />
  <nc-content-unavailable-view class="centered" image={holdsContainers(place) ? PLACE_SYMBOL.all : placeSymbol(place)} text={`No ${noun} Open`}></nc-content-unavailable-view>
</nc-screen>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
