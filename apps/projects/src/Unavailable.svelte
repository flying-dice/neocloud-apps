<script lang="ts">
  /**
   * An empty, loading or failed list, in the middle of the space below the bar, as SwiftUI lays a ContentUnavailableView
   * over a List: the kit's nc-content-unavailable-view.
   */
  interface Props { image?: string; text: string; secondary?: string; button?: string; onbutton?: () => void; loading?: boolean; below?: number }
  let { image, text, secondary, button, onbutton, loading = false, below = 0 }: Props = $props();
</script>

<nc-content-unavailable-view class="centered" style:--below={below + 'px'} configuration={loading ? 'loading' : undefined} {image} {text}
  secondary-text={secondary} button-title={button} button-style={button ? 'gray' : undefined} onbuttonTapped={onbutton}></nc-content-unavailable-view>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - var(--below)); }
</style>
