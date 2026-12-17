<script>
  import Toolbar from 'framework7-svelte/components/toolbar.svelte';

  // A sibling of PageContent so the controls stay put as the title and rows scroll.
  let { search, children, ...rest } = $props();
</script>

<Toolbar bottom outline={false} class="nc-collection-toolbar" {...rest}>
  {@render search?.()}
  {@render children?.()}
</Toolbar>

<style>
  :global(.nc-collection-toolbar) {
    --f7-toolbar-height: 64px;
    --f7-toolbar-inner-padding-left: var(--nc-gutter);
    --f7-toolbar-inner-padding-right: var(--nc-gutter);
    --f7-toolbar-link-color: var(--f7-theme-color);
    --nc-control-bg: var(--nc-card);
    --nc-edge: rgb(0 0 0 / 10%);
    --nc-shadow: 0 3px 12px rgb(0 0 0 / 10%), inset 0 0 0 1px var(--nc-edge);
  }
  :global(.dark .nc-collection-toolbar) { --nc-edge: rgb(255 255 255 / 19%); }
  /* Framework7 already reserves the bottom inset. Centre the controls inside
     the remaining 64 pt instead of applying its extra 16 pt twice. */
  :global(.ios .nc-collection-toolbar.toolbar-bottom .toolbar-inner) {
    padding-bottom: 0;
    justify-content: flex-end;
    gap: 12px;
  }
  :global(.nc-collection-toolbar .nc-search.searchbar),
  :global(.nc-collection-toolbar.toolbar .toolbar-inner > .link) {
    background: var(--nc-control-bg);
    box-shadow: var(--nc-shadow);
    border-radius: 100px;
  }
  @supports (backdrop-filter: blur(1px)) {
    @media (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference) {
      :global(.nc-collection-toolbar .nc-search.searchbar),
      :global(.nc-collection-toolbar.toolbar .toolbar-inner > .link) {
        background: color-mix(in srgb, var(--nc-control-bg) 78%, transparent);
        backdrop-filter: blur(20px) saturate(150%);
      }
    }
  }
  @media (prefers-contrast: more) {
    :global(.nc-collection-toolbar),
    :global(.dark .nc-collection-toolbar) { --nc-edge: var(--f7-text-color); }
  }
  /* Do not offset the field when the page's large title collapses. */
  :global(.nc-collection-toolbar .nc-search.searchbar) {
    --f7-searchbar-input-bg-color: transparent;
    flex: 1; min-width: 0; margin: 0; top: 0; transform: none;
  }
  :global(.nc-collection-toolbar.toolbar .toolbar-inner > .link) {
    flex: none; min-width: var(--nc-action); min-height: var(--nc-action);
    width: var(--nc-action); height: var(--nc-action); padding: 0; margin: 0;
    color: var(--f7-theme-color);
  }
  :global(.nc-collection-toolbar .link .icon) { font-size: 21px; }
  :global(.nc-collection-toolbar .link:focus-visible) { outline: 2px solid var(--f7-theme-color); }
</style>
