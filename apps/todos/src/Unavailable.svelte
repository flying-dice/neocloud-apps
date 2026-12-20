<script lang="ts">
  // An empty, failed or no-results state, in the middle of the space below the bar, as SwiftUI lays a
  // ContentUnavailableView over a List: the kit's view, its button gray as the prototype's bordered one.
  let { image, text, secondary, button, onbutton }: { image: string; text: string; secondary?: string; button?: string; onbutton?: () => void } = $props();
</script>

<nc-content-unavailable-view class="centered" class:lifted={!button} {image} {text} secondary-text={secondary}
  button-title={button} button-style={button ? 'gray' : undefined} onbuttonTapped={onbutton}></nc-content-unavailable-view>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* An empty state without a button sits 12 pt higher than one with, as SwiftUI's ContentUnavailableView does (measured in Keychain). */
  .centered.lifted { translate: 0 -12px; }
</style>
