<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { itemLink } from './attachments.js';
  import { forgetMenu, menuEntries } from './terminal.svelte.js';

  /** More's menu in a Framework7 Popover under its button: a List of Copy, Paste and New Session, each unavailable when
   *  it can do nothing. It opens when mounted and closes when the window asks (terminal.svelte.js); the window forgets
   *  it only once Framework7 reports it closed, so a menu dismissed or replaced while it opens gets no late callback. */
  let { menu } = $props();
  const { key, target } = untrack(() => ({ ...menu }));
  // The entries as they were when the menu opened: a selection made or a shell ending meanwhile does not move them.
  const entries = untrack(menuEntries);

  let popover;
  let content;
  let dismissed = false;
  let chosen = false;
  const items = () => [...content.querySelectorAll('[data-entry]:not([aria-disabled="true"])')];

  onMount(() => {
    // Framework7's List draws each choice as a link in a list item. Each link is a menu item (itemLink below); the list
    // and its items step aside so the popover keeps its menu semantics.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    f7ready(() => {
      if (!dismissed) popover.instance().open(target, false);
    });
  });

  // Another menu, the Session sheet or a confirmation was asked for: this one closes first.
  $effect(() => {
    if (menu.closing) untrack(close);
  });

  function close() {
    if (!dismissed) popover.instance()?.close(false);
  }

  function onOpen() {
    items()[0]?.focus({ preventScroll: true });
  }

  // Dismissed without a choice, focus goes back to More unless the person has moved it out of the menu. A choice moves
  // focus itself: to the terminal, or to the confirmation it asks.
  function onClose() {
    dismissed = true;
    const active = document.activeElement;
    if (!chosen && !menu.next && (!active || active === document.body || content.contains(active)) && target.isConnected) {
      target.focus({ preventScroll: true });
    }
  }

  // Framework7 closes a popover from its backdrop only after a touchstart there; a mouse or trackpad click closes it too.
  function outside(event) {
    if (!dismissed && event.target.classList?.contains('popover-backdrop')) close();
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
    if (step && list.length) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    } else if ((event.key === 'Home' || event.key === 'End') && list.length) {
      event.preventDefault();
      list.at(event.key === 'Home' ? 0 : -1).focus();
    } else if ((event.key === 'Enter' || event.key === ' ') && at >= 0) {
      event.preventDefault();
      choose(Number(list[at].dataset.entry));
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  function choose(index) {
    const entry = entries[index];
    if (dismissed || !entry?.enabled) return;
    chosen = true;
    close();
    entry.run();
  }
</script>

<svelte:document onclick={outside} />

<!-- The menu opens and closes without a transition, as the prototype's pull-down does. -->
<Popover animate={false} bind:this={popover} class="tm-menu" targetEl={target} data-testid="terminal-menu"
  onkeydown={keydown} onPopoverOpen={onOpen} onPopoverClose={onClose} onPopoverClosed={() => forgetMenu(key)}>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label="More" bind:this={content} onclick={click}>
    <List menuList dividers>
      {#each entries as entry, index (entry.test)}
        {#snippet glyph()}<Icon f7={entry.icon} aria-hidden="true" />{/snippet}
        <ListItem link title={entry.label} disabled={!entry.enabled} after={glyph} {@attach itemLink({
          'aria-label': entry.label, role: 'menuitem', 'aria-disabled': entry.enabled ? null : 'true',
          'data-entry': index, 'data-testid': entry.test, tabindex: -1, href: null })} />
      {/each}
    </List>
  </div>
</Popover>
