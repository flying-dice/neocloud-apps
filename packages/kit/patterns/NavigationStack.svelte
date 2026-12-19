<script>
  import { attrs } from './attrs.js';

  /**
   * A navigation stack of Screens: the last child is on top, with the bar's back button to the one before. `onpop`
   * runs when the person goes back (the back button or an edge swipe), with the screen now shown. In a SplitView,
   * `column` is primary, secondary or compact. `bar`: 'solid' gives every screen's bar iOS 12's look: the bar material
   * (translucent) with its hairline, at the top of the content as when it scrolls under, never the transparent scroll-edge
   * look; with it, titles are small unless a Screen asks for a large one, and a screen's search field sits on the page
   * under the bar, as the shell's (packages/shell/STYLE-GUIDE.md).
   */
  let { largeTitles = true, toolbar = false, bar, column, onpop, children, ...rest } = $props();
  const solid = $derived(bar === 'solid');

  function follow(nav) {
    const shown = event => onpop?.(event.detail?.viewController);
    nav.addEventListener('didShow', shown);
    return () => nav.removeEventListener('didShow', shown);
  }
</script>

<nc-navigation-controller prefers-large-titles={(largeTitles && !solid) || undefined} toolbar-hidden={toolbar ? 'false' : 'true'}
  standard-appearance={solid ? 'default' : undefined} scroll-edge-appearance={solid ? 'default' : undefined}
  style={solid ? '--nc-search-lift: 0px; --nc-search-after: -1px' : undefined}
  {@attach follow} {@attach attrs({ slot: column })} {...rest}>
  {@render children?.()}
</nc-navigation-controller>
