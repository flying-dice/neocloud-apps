<script>
  import { attrs } from './attrs.js';
  import { buildMenu } from './menus.js';
  import { canDictate, dictate } from './dictation.js';

  /**
   * One screen in a navigation stack: its bar (back, leading and trailing items), an optional large title and search
   * field, its ground and its content. Put Screens in a NavigationStack (or a split view's column).
   *
   * `items`: { leading?, trailing? }, each a list of { systemItem?, title?, image?, label?, prominent?, disabled?,
   *   id?, onselect(item element), menu?, testid }. systemItem is UIKit's (add, done, cancel, edit, compose, trash…).
   *   `menu` (menus.js) makes the item a pull-down: a tap opens it (Mail's ⋯). `destructive` draws it in red.
   * `toolbarItems`: the screen's bottom toolbar (UIKit's toolbarItems), the same items plus { systemItem: 'flexibleSpace' }
   *   between them; shown while the NavigationStack has `toolbar` set (Mail's Read · Archive · Delete when selecting).
   * `largeTitle`: the title sits large at the top and collapses into the bar on scroll (Settings, Contacts).
   * `search`: the search field's placeholder; `onsearch(text)` as it changes.
   * `ground`: grouped (Settings, forms) or plain (lists of people, a transcript).
   * `fill`: the content is at least as tall as the screen below its bar, so a Composer or footer sits at its foot
   *   (a conversation).
   * `barAppearance`: the bar's look at the top of the content; 'default' keeps the bar's material and hairline there
   *   (Messages' conversation), where it would otherwise be transparent.
   * `titleView`: a snippet drawn in place of the bar's title, such as Messages' avatar over the name; `barHeight` (points)
   *   makes the bar tall enough for it (Messages: 88).
   */
  let {
    title = '', largeTitle = false, search, onsearch, ground = 'grouped', fill = false, titleView, barHeight, barAppearance, items = {}, toolbarItems = [], children, toolbar, ...rest
  } = $props();

  /** A bar item's pull-down, set from code (the kit reads it as a property). */
  const pulldown = item => element => { element.menu = item.menu ? buildMenu(item.menu) : null; };

  function searching(bar) {
    const changed = event => onsearch?.(event.detail?.text ?? bar.text ?? '');
    // The field's mic dictates into it, as iOS's search fields do (where the browser can).
    bar.showsBookmarkButton = canDictate();
    const listen = () => dictate({ onresult: text => { bar.text = text; onsearch?.(text); } });
    bar.addEventListener('textDidChange', changed);
    bar.addEventListener('bookmarkButtonClicked', listen);
    return () => { bar.removeEventListener('textDidChange', changed); bar.removeEventListener('bookmarkButtonClicked', listen); };
  }
</script>

{#snippet barItem(item, slot)}
  <ui-bar-button-item {@attach attrs({ slot })} system-item={item.systemItem} title={item.title} image={item.image} aria-label={item.label} id={item.id}
    item-style={item.prominent ? 'done' : undefined} tint-color={item.destructive ? 'systemRed' : undefined}
    disabled={item.disabled || undefined} data-testid={item.testid} {@attach pulldown(item)}
    onprimaryActionTriggered={event => item.onselect?.(event.currentTarget)}></ui-bar-button-item>
{/snippet}

<ui-view-controller {title} large-title-display-mode={largeTitle ? 'always' : 'never'}
  view-background-color={ground === 'grouped' ? 'systemGroupedBackground' : 'systemBackground'} scroll-edge-appearance={barAppearance}
  style:--ui-m-navigation-bar-height={barHeight ? barHeight + 'px' : undefined} {...rest}>
  {#if titleView}<div class="title-view" {@attach attrs({ slot: 'title-view' })}>{@render titleView()}</div>{/if}
  {#each items.leading ?? [] as item, index (index)}{@render barItem(item, 'leading-items')}{/each}
  {#each items.trailing ?? [] as item, index (index)}{@render barItem(item, 'trailing-items')}{/each}
  {#each toolbarItems as item, index (index)}{@render barItem(item, 'toolbar-items')}{/each}
  {#if search != null}
    <ui-search-bar slot="search" placeholder={search} {@attach searching}></ui-search-bar>
  {/if}
  <div class="content" class:fill style:--_search-height={search ? '52px' : undefined}>{@render children?.()}</div>
  {@render toolbar?.()}
</ui-view-controller>

<style>
  /* The screen's content fills at least the visible area, so a composer or footer can sit at its foot. */
  .content { display: flex; flex-direction: column; }
  .title-view { display: grid; justify-items: center; }
  /* The window's height, which shrinks above the keyboard (100dvh doesn't, on iOS). */
  /* The space between the bars: the window less the content's top and bottom insets (the bar, the home indicator or
     the toolbar), which the view controller passes down. */
  .fill { min-height: calc(var(--ui-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
