<script>
  /**
   * The iPad window, as Settings, Mail and Notes lay it out: a sidebar (`primary`) beside the content (`secondary`).
   * Where the window is too narrow for both (a phone, a narrow iPad window) the split collapses to one column and
   * `compact` is shown instead: usually one NavigationStack with the sidebar's screen and, pushed on it, the content's.
   * Each snippet renders one NavigationStack with `column` set to primary, secondary or compact.
   *
   * `oncollapse(collapsed)` says which arrangement is showing, at first and on every change, so the app knows whether
   * choosing a row pushes (compact) or fills the content column. `sidebarWidth` is in points.
   *
   * With `supplementary` it is iPadOS Notes' three columns (STYLE-GUIDE rule 19): places (`primary`), the list
   * (`supplementary`, `listWidth` points) and the item (`secondary`). At rest the places are hidden; the sidebar button
   * on the list shows them. `expanded` gives the item the whole window (the item's own expand button sets it).
   */
  let { primary, supplementary, secondary, compact, oncollapse, sidebarWidth = 320, listWidth = 380, expanded = false, ...rest } = $props();
  const triple = $derived(!!supplementary);

  let collapsed = $state(false);

  // The item fills the window, or the columns come back as they were at rest (the list beside the item).
  let element = $state();
  $effect(() => {
    if (!element || !triple) return;
    element.displayMode = expanded ? 'secondaryOnly' : 'oneBesideSecondary';
  });

  function follow(split) {
    element = split;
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

<nc-split-view-controller split-style={triple ? 'tripleColumn' : 'doubleColumn'} preferred-display-mode="oneBesideSecondary"
  preferred-split-behavior={triple ? 'tile' : undefined} preferred-primary-column-width={sidebarWidth}
  preferred-supplementary-column-width={triple ? listWidth : undefined}
  display-mode-button-visibility={expanded ? 'never' : 'automatic'} {@attach follow} {...rest}>
  {#if collapsed}
    {@render compact?.()}
  {:else}
    {@render primary?.()}
    {@render supplementary?.()}
    {@render secondary?.()}
  {/if}
</nc-split-view-controller>
