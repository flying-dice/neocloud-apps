<!-- While a row's change is being made, the kit's spinner stands where its picture goes (the row keeps the picture's
     place clear: content.ts's CLEAR_TILE), as iOS 18 Settings' Wi-Fi puts a spinner where the tick goes while it joins
     a network. The shell's row has no spinner in place of its picture (README), so this is Pages' own, from kit atoms. -->
<nc-activity-indicator-view class="spinner" aria-hidden="true"></nc-activity-indicator-view>

<style>
  /* In the row's sliding layer (it moves with a swipe): the picture starts at the row's layout margin and is 29 pt; the
     spinner is 20 pt, centred in it. */
  .spinner { position: absolute; inset-inline-start: calc(var(--nc-m-list-inset-grouped-inset, 20px) + 4.5px); top: calc(50% - 10px); pointer-events: none; }
</style>
