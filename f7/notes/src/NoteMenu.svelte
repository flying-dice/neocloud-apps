<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { app, closeSheet, noteAction, openMoveMenu } from './notes.svelte.js';

  /** One opening of a note menu in a Framework7 Popover: the note's actions (from its ••• button, or for a row from its
   *  context menu or a left swipe), or the folders to move the open note to. `menu` is `{ sheet, dismissed }`. */
  let { menu, onGone } = $props();

  // What the menu offers is decided as it opens.
  const { sheet, title, items, target } = untrack(() => {
    const sheet = menu.sheet;
    if (sheet.kind === 'move') {
      return {
        sheet, title: 'Move to folder', target: document.querySelector('[data-testid=notes-actions]'),
        items: app.folders.map(folder => {
          const current = app.note?.folder === folder.id;
          return { action: 'move-to', id: folder.id, label: folder.name, glyph: current ? 'checkmark' : 'folder', current };
        }),
      };
    }
    const note = app.notes.find(n => n.id === sheet.id) ?? app.note;
    const pin = { label: note.pinned ? 'Unpin note' : 'Pin note', glyph: note.pinned ? 'pin_slash' : 'pin' };
    const trash = { label: 'Delete note', glyph: 'trash', destructive: true };
    return sheet.row
      ? {
        sheet, title: 'Note actions', target: document.querySelector(`[data-testid="notes-note-${note.id}"]`),
        items: [{ action: 'row-pin', id: note.id, ...pin }, { action: 'row-trash', id: note.id, ...trash }],
      }
      : {
        sheet, title: 'Note actions', target: document.querySelector('[data-testid=notes-actions]'),
        items: [{ action: 'pin', ...pin }, { action: 'move', label: 'Move to folder', glyph: 'folder' }, { action: 'trash', ...trash }],
      };
  });

  let popover;
  let content;
  const choices = () => [...content.querySelectorAll('[data-index]')];

  onMount(() => {
    // Framework7's List draws each choice as a link in a list item. Make the links the menu's items, moved between by
    // the arrow keys, each marked with its place in the menu for the click and key handlers.
    for (const node of content.querySelectorAll('ul, li')) node.setAttribute('role', 'none');
    for (const li of content.querySelectorAll('li[data-choice]')) {
      const link = li.querySelector('a');
      link.setAttribute('role', 'menuitem');
      link.dataset.index = li.dataset.choice;
      if (li.dataset.current) link.setAttribute('aria-current', li.dataset.current);
      link.removeAttribute('href');
      link.tabIndex = -1;
    }
    f7ready(() => { if (!menu.dismissed) popover.instance().open(target); });
  });

  // Another menu, a form or an alert took this one's place, or the app closed it.
  $effect(() => {
    if (app.sheet !== sheet) untrack(() => popover?.instance()?.close());
  });

  function opening() {
    const current = choices().find(choice => choice.getAttribute('aria-current') === 'true');
    (current ?? choices()[0])?.focus({ preventScroll: true });
  }

  function closing() {
    menu.dismissed = true;
    if (app.sheet === sheet) closeSheet();
    if (target?.isConnected && !target.closest('[inert]') && content.contains(document.activeElement)) {
      target.focus({ preventScroll: true });
    }
  }

  function choose(index) {
    if (menu.dismissed) return;
    const item = items[index];
    popover.instance()?.close();
    if (item.action === 'move') openMoveMenu();
    else noteAction(item.action, item.id);
  }

  // One listener for every choice: a List item's handler would also run for its link.
  function click(event) {
    const choice = event.target.closest('[data-index]');
    if (choice) choose(Number(choice.dataset.index));
  }

  function keydown(event) {
    const list = choices();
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
      popover.instance()?.close();
    }
  }
</script>

<!-- A menu can be dismissed or replaced while it opens. Without the open and close transitions, both finish
     synchronously, so no late transition callback can reach a popover that has already been destroyed. -->
<Popover animate={false} bind:this={popover} class="notes-menu {menu.dismissed ? 'notes-menu-leaving' : ''}"
  targetEl={target} onkeydown={keydown} onPopoverClose={closing} onPopoverOpen={opening} onPopoverClosed={onGone}
  data-testid="notes-menu">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label={title} bind:this={content} inert={menu.dismissed} onclick={click}>
    <List menuList dividers class="notes-menu-list">
      {#each items as item, index (index)}
        <ListItem link noChevron title={item.label} data-choice={index} data-current={item.current === undefined ? undefined : String(item.current)}
          class={item.destructive ? 'notes-destructive' : ''}>
          {#snippet after()}<Icon aria-hidden="true" f7={item.glyph} size={20} />{/snippet}
        </ListItem>
      {/each}
    </List>
  </div>
</Popover>
