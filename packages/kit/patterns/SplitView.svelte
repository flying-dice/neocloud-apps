<script>
  /**
   * The iPad window, as Settings, Mail and Notes lay it out: a sidebar (`primary`) beside the content (`secondary`).
   * Where the window is too narrow for both (a phone, a narrow iPad window) the split collapses to one column and
   * `compact` is shown instead: usually one NavigationStack with the sidebar's screen and, pushed on it, the content's.
   * Each snippet renders one NavigationStack with `column` set to primary, secondary or compact.
   *
   * `oncollapse(collapsed)` says which arrangement is showing, at first and on every change, so the app knows whether
   * choosing a row pushes (compact) or fills the content column. `sidebarWidth` is in points.
   */
  let { primary, secondary, compact, oncollapse, sidebarWidth = 320, ...rest } = $props();

  let collapsed = $state(false);

  function follow(split) {
    const set = value => { collapsed = value; oncollapse?.(value); };
    const collapse = () => set(true);
    const expand = () => set(false);
    split.addEventListener('didCollapse', collapse);
    split.addEventListener('didExpand', expand);
    set(!!split.isCollapsed);
    return () => {
      split.removeEventListener('didCollapse', collapse);
      split.removeEventListener('didExpand', expand);
    };
  }
</script>

<nc-split-view-controller split-style="doubleColumn" preferred-display-mode="oneBesideSecondary"
  preferred-primary-column-width={sidebarWidth} {@attach follow} {...rest}>
  {#if collapsed}
    {@render compact?.()}
  {:else}
    {@render primary?.()}
    {@render secondary?.()}
  {/if}
</nc-split-view-controller>
