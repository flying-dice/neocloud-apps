<script>
  /**
   * What a screen shows with nothing in it, failing to load, or loading (`loading`): a symbol, a title, a sentence and
   * an optional action. Never an empty screen. `centered`: in the middle of the space the screen's content has below
   * its search field (as SwiftUI lays ContentUnavailableView over a List).
   */
  let { symbol = 'tray', title, message, action, actionStyle = 'filled', onaction, loading = false, centered = false, ...rest } = $props();
</script>

<ui-content-unavailable-view configuration={loading ? 'loading' : undefined} image={loading ? undefined : symbol} text={title}
  secondary-text={message} button-title={action} button-style={action ? actionStyle : undefined}
  onbuttonTapped={() => onaction?.()} class:centered {...rest}></ui-content-unavailable-view>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--ui-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - var(--_search-height, 0px) - 5px); }
</style>
