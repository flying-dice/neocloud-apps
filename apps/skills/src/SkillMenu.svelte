<script>
  import { onMount, untrack } from 'svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { addFile, copy, edit, isRoot, removeFile, removeSkill, renameFile, renameSkill, selected } from './skills.svelte.js';
  import { isShown } from './focus.js';

  /** One opening of the reader's Skill actions in a Framework7 Popover, beside its ••• button. `menu` is
   *  `{ key, target, close, dismissed }` (menu.svelte.js): `close` asks the menu to close, `dismissed` records that it
   *  has closed or never opened. onGone runs once Framework7 has closed it. */
  let { menu, onGone } = $props();

  // What the menu offers is decided as it opens: the file's own actions only for a file other than SKILL.md, and the
  // deletes red and last (story 007).
  const { target, items } = untrack(() => ({
    target: menu.target,
    items: [
      { label: 'Edit', glyph: 'square_pencil', run: edit },
      { label: 'Copy Text', glyph: 'doc_on_doc', run: copy },
      { label: 'Add File', glyph: 'doc_append', run: addFile },
      { label: 'Rename Skill', glyph: 'pencil', run: renameSkill },
      ...(isRoot(selected()) ? [] : [
        { label: 'Rename File', glyph: 'pencil', run: renameFile },
        { label: 'Delete File', glyph: 'trash', run: removeFile, destructive: true },
      ]),
      { label: 'Delete Skill', glyph: 'trash', run: removeSkill, destructive: true },
    ],
  }));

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
      link.removeAttribute('href');
      link.tabIndex = -1;
    }
    f7ready(() => {
      // Dismissed before it could open: it never opens, and goes.
      if (menu.close || !isShown(target)) {
        menu.dismissed = true;
        onGone();
      } else popover.instance().open(target);
    });
  });

  // Escape, or the button it opened from went (the layout changed, or the skill closed): the menu goes.
  $effect(() => {
    if (menu.close) untrack(() => { if (popover?.instance()?.opened) popover.instance().close(); });
  });

  function opening() {
    if (content) choices()[0]?.focus({ preventScroll: true });
  }

  function closing() {
    menu.dismissed = true;
    if (content?.contains(document.activeElement) && isShown(target)) target.focus({ preventScroll: true });
  }

  function choose(index) {
    if (menu.dismissed) return;
    // Back on the ••• button first: what the choice opens (a form, a question, the editor) returns focus there.
    if (isShown(target)) target.focus({ preventScroll: true });
    popover.instance()?.close();
    items[index].run();
  }

  // One listener for every choice: a List item's handler would also run for its link.
  function click(event) {
    const choice = event.target.closest('[data-index]');
    if (choice) choose(Number(choice.dataset.index));
  }

  function keydown(event) {
    // A key that reaches a menu already closed and taken down (dismissed by a key pressed in the same moment).
    if (!content) return;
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

<!-- A menu can be dismissed or replaced while it opens. Without the open and close transitions both finish
     synchronously, so no late transition callback can reach a popover that has already been destroyed (the launcher's
     finding). -->
<Popover animate={false} bind:this={popover} class="skills-menu {menu.dismissed ? 'skills-menu-leaving' : ''}"
  targetEl={target} onkeydown={keydown} onPopoverOpen={opening} onPopoverClose={closing} onPopoverClosed={onGone}
  data-testid="skills-menu">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
  <div role="menu" aria-label="Skill actions" bind:this={content} inert={menu.dismissed} onclick={click}>
    <List menuList dividers class="skills-menu-list">
      {#each items as item, index (item.label)}
        <ListItem link noChevron title={item.label} data-choice={index} class={item.destructive ? 'skills-destructive' : ''}>
          {#snippet after()}<Icon aria-hidden="true" f7={item.glyph} size={20} />{/snippet}
        </ListItem>
      {/each}
    </List>
  </div>
</Popover>
