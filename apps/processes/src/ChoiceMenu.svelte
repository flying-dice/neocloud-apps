<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { app, chooseInterval, closeMenu, intervals } from './processes.svelte.js';
  import { sorts } from './process.js';
  import { isShown } from './focus.js';

  /** One opening of the Sort By or Refresh Every menu in a Framework7 Popover: a single choice, the current one checked.
   *  `entry` is `{ key, menu, dismissed }`; the menu is `{ kind, target }`. */
  let { entry, onGone } = $props();

  // What the menu offers is decided as it opens.
  const { menu, title, choices, target } = untrack(() => {
    const menu = entry.menu;
    const sort = menu.kind === 'sort';
    const options = sort ? sorts : intervals;
    const current = sort ? app.sort : app.interval;
    return {
      menu, target: menu.target, title: sort ? 'Sort By' : 'Refresh Every',
      choices: options.map(([value, label]) => ({ value, label, checked: value === current })),
    };
  });

  let popover;
  let content;
  const items = () => [...content.querySelectorAll('[data-index]')];

  onMount(() => {
    // Framework7's List draws each choice as a link in a list item. Make the links the menu's radio items, moved
    // between by the arrow keys, each marked with its place in the menu for the click and key handlers.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    for (const li of content.querySelectorAll('li[data-choice]')) {
      const link = li.querySelector('a');
      link.setAttribute('role', 'menuitemradio');
      link.setAttribute('aria-checked', li.dataset.checked);
      link.dataset.index = li.dataset.choice;
      link.removeAttribute('href');
      link.tabIndex = -1;
    }
    f7ready(() => { if (!entry.dismissed && app.menu === menu) popover.instance().open(target); });
  });

  // The app closed the menu, or another took its place.
  $effect(() => {
    if (app.menu !== menu) untrack(() => { entry.dismissed = true; popover?.instance()?.close(); });
  });

  function opening() {
    const list = items();
    (list.find(item => item.getAttribute('aria-checked') === 'true') ?? list[0])?.focus({ preventScroll: true });
  }

  function closing() {
    entry.dismissed = true;
    closeMenu(menu);
    if (content.contains(document.activeElement) || document.activeElement === document.body) {
      if (isShown(target)) target.focus({ preventScroll: true });
    }
  }

  function choose(index) {
    if (entry.dismissed) return;
    const { value } = choices[index];
    popover.instance()?.close();
    if (menu.kind === 'sort') app.sort = value;
    else chooseInterval(value);
  }

  // One listener for every choice: a List item's handler would also run for its link.
  function click(event) {
    const choice = event.target.closest('[data-index]');
    if (choice) choose(Number(choice.dataset.index));
  }

  function keydown(event) {
    const list = items();
    const at = list.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && at >= 0) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      list[event.key === 'Home' ? 0 : list.length - 1].focus();
    } else if ((event.key === 'Enter' || event.key === ' ') && at >= 0) {
      event.preventDefault();
      choose(at);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      event.stopPropagation();
      popover.instance()?.close();
    }
  }
</script>

<!-- A menu can be dismissed or replaced while it opens. Without the open and close transitions both finish
     synchronously, so no late transition callback can reach a popover that has already been destroyed. -->
<Popover animate={false} bind:this={popover} class="processes-menu {entry.dismissed ? 'processes-menu-leaving' : ''}"
  targetEl={target} onkeydown={keydown} onPopoverOpen={opening} onPopoverClose={closing} onPopoverClosed={onGone}
  data-testid="choice-menu">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label={title} bind:this={content} inert={entry.dismissed} onclick={click}>
    <p class="processes-menu-title" aria-hidden="true">{title}</p>
    <List menuList dividers class="processes-menu-list">
      {#each choices as choice, index (choice.value)}
        <ListItem link noChevron title={choice.label} data-choice={index} data-checked={String(choice.checked)}>
          {#snippet media()}<Icon aria-hidden="true" f7="checkmark" class={choice.checked ? '' : 'processes-unchecked'} />{/snippet}
        </ListItem>
      {/each}
    </List>
  </div>
</Popover>
