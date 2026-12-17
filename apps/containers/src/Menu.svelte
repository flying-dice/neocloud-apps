<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { itemLink } from './attachments.js';
  import { forgetMenu, returnFocus, transients } from './transients.svelte.js';

  /** A menu in a Framework7 Popover, opened from its control: a List of the choices. The More menu's Stop or Start and
   *  Restart carry their glyphs; the Restart Policy menu is a single choice with a check by the current one. */
  let { menu } = $props();
  const { key, title, entries, target } = untrack(() => ({ ...menu }));
  const single = entries.some(entry => entry.checked !== undefined);

  let popover;
  let content;
  let dismissed = false;
  const items = () => [...content.querySelectorAll('[data-entry]')];

  onMount(() => {
    // Framework7's List draws each choice as a link in a list item. Each link is a menu item (itemLink below); the list
    // and its items step aside so the popover keeps its menu semantics.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    f7ready(() => {
      // A menu dismissed before Framework7 was ready never opens.
      if (dismissed || transients.menu?.key !== key || transients.menu.dismissed) forgetMenu(key);
      else popover.instance().open(target, false);
    });
  });

  function opening() {
    (items().find(item => item.getAttribute('aria-checked') === 'true') ?? items()[0])?.focus({ preventScroll: true });
  }

  function closing() {
    dismissed = true;
    returnFocus(target, content);
  }

  // Framework7 closes a popover from its backdrop only after a touchstart there. On a touch screen it ignores a mouse
  // or trackpad click, so the menu closes on any click on its backdrop.
  function outside(event) {
    if (!dismissed && event.target.classList?.contains('popover-backdrop')) popover.instance()?.close(false);
  }

  function click(event) {
    const item = event.target.closest('[data-entry]');
    if (item) {
      event.preventDefault();
      choose(Number(item.dataset.entry));
    }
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
      // Escape closes the menu alone, not the sheet it opened over.
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
      }
      popover.instance()?.close(false);
    }
  }

  function choose(index) {
    if (dismissed) return;
    popover.instance()?.close(false);
    entries[index].run();
  }
</script>

<svelte:document onclick={outside} />

<!-- The menu opens and closes without a transition and leaves the state only once Framework7 reports it closed, so a
     menu dismissed or replaced while it opens never gets a late callback after it is gone. -->
<Popover animate={false} bind:this={popover} class="ct-menu" data-testid="menu" targetEl={target}
  onkeydown={keydown} onPopoverOpen={opening} onPopoverClose={closing} onPopoverClosed={() => forgetMenu(key)}>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label={title} bind:this={content} onclick={click}>
    <List menuList dividers>
      {#each entries as entry, index}
        {#snippet mark()}<Icon f7="checkmark" size={17} class={entry.checked ? '' : 'ct-unchecked'} aria-hidden="true" />{/snippet}
        {#snippet glyph()}<Icon f7={entry.glyph} size={20} aria-hidden="true" />{/snippet}
        <ListItem link title={entry.label} class={entry.danger ? 'ct-danger' : undefined} media={single ? mark : undefined}
          after={entry.glyph ? glyph : undefined} {@attach itemLink({
            'aria-label': entry.label, role: single ? 'menuitemradio' : 'menuitem',
            'aria-checked': single ? String(Boolean(entry.checked)) : undefined, 'data-entry': index, tabindex: -1, href: null,
            'data-testid': entry.testid })} />
      {/each}
    </List>
  </div>
</Popover>
