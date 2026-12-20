<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { itemLink } from './attachments.js';
  import { forgetMenu, restoreFocus } from './projects.svelte.js';

  /** A card's, a project's or a page's actions, or the dirty form's choice, in a Framework7 Popover opened from its
   *  control: a List of the choices, destructive choices in red. */
  let { menu } = $props();
  const { key, title, entries, target } = untrack(() => ({ ...menu }));

  let popover;
  let content;
  let dismissed = false;
  const items = () => [...content.querySelectorAll('[data-entry]')];

  onMount(() => {
    // Framework7's List draws each choice as a link in a list item. Each link is a menu item (itemLink below); the list
    // and its items step aside so the popover keeps its menu semantics.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    f7ready(() => {
      if (!dismissed) popover.instance().open(target, false);
    });
  });

  // Another menu was asked for: this one closes first (projects.svelte.js).
  $effect(() => {
    if (menu.closing) untrack(() => { if (!dismissed) popover.instance()?.close(false); });
  });

  function opening() {
    items()[0]?.focus({ preventScroll: true });
  }

  // Focus goes back to the opener unless the reader has moved it out of the menu.
  function closing() {
    dismissed = true;
    const active = document.activeElement;
    if (!active || active === document.body || content.contains(active)) restoreFocus(target);
  }

  // Framework7 closes a popover from its backdrop only after a touchstart there; a mouse or trackpad click closes it too.
  function outside(event) {
    if (!dismissed && event.target.classList?.contains('popover-backdrop')) popover.instance()?.close(false);
  }

  function click(event) {
    const item = event.target.closest('[data-entry]');
    if (!item) return;
    event.preventDefault();
    choose(Number(item.dataset.entry));
  }

  function keydown(event) {
    const list = items();
    const at = list.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      list.at(event.key === 'Home' ? 0 : -1).focus();
    } else if ((event.key === 'Enter' || event.key === ' ') && at >= 0) {
      event.preventDefault();
      choose(at);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      popover.instance()?.close(false);
    }
  }

  function choose(index) {
    if (dismissed) return;
    popover.instance()?.close(false);
    entries[index].run?.();
  }
</script>

<svelte:document onclick={outside} />

<!-- The menu opens and closes without a transition and leaves the state only once Framework7 reports it closed, so a
     menu dismissed or replaced while it opens never gets a late callback after it is gone. -->
<Popover animate={false} bind:this={popover} class="pj-menu" role="dialog" aria-label={title} data-testid="menu"
  targetEl={target} onkeydown={keydown} onPopoverOpen={opening} onPopoverClose={closing}
  onPopoverClosed={() => forgetMenu(key)}>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label={title} bind:this={content} onclick={click}>
    <List menuList dividers>
      {#each entries as entry, index (index)}
        <ListItem link title={entry.label} class={entry.danger ? 'pj-danger' : ''} {@attach itemLink({
          'aria-label': entry.label, role: 'menuitem', 'data-entry': index, 'data-testid': entry.test, tabindex: -1,
          href: null })} />
      {/each}
    </List>
  </div>
</Popover>
