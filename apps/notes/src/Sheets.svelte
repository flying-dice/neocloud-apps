<script>
  /** What app.sheet holds, drawn with Framework7: the note and move menus, the New Folder form and the alerts. */
  import { untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { f7, f7ready } from 'framework7-svelte/shared/f7.js';
  import { addFolder, app, canAddFolder, closeSheet, editFolderName, folderName, noteAction, sheetError } from './notes.svelte.js';
  import { LIMIT } from './note.js';
  import { isShown } from './focus.js';
  import { childAttributes, pressable } from './elements.js';
  import NoteMenu from './NoteMenu.svelte';

  // ======== the note and move menus: one Popover per opening, kept until it has closed ========
  let menus = $state([]);
  let openings = 0;
  $effect(() => {
    const sheet = app.sheet;
    if (sheet?.kind !== 'actions' && sheet?.kind !== 'move') return;
    untrack(() => { menus.push({ key: ++openings, sheet, dismissed: false }); });
  });
  const forget = key => { menus = menus.filter(menu => menu.key !== key); };

  // ======== the New Folder form in a Popup ========
  let form = $state(null);
  let opener = null;
  let error = $derived(sheetError());
  // The Add button and Enter in the name field are held back by the same rule.
  let blocked = $derived(!canAddFolder());
  $effect(() => {
    if (app.sheet?.kind === 'folder' && form !== app.sheet) {
      untrack(() => { if (!form) opener = document.activeElement; });
      form = app.sheet;
    }
  });
  const formOpen = $derived(!!form && app.sheet === form);

  function formOpened(popup) {
    const input = popup.el.querySelector('input');
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    input.scrollLeft = input.scrollWidth;
  }
  function formClosed() {
    if (app.sheet === form) closeSheet();
    form = null;
    if (!app.sheet && isShown(opener)) opener.focus({ preventScroll: true });
    opener = null;
  }

  // ======== the alerts in Framework7 Dialogs ========
  let shownAlert = null;
  $effect(() => {
    const sheet = app.sheet;
    untrack(() => {
      if (shownAlert && shownAlert.sheet !== sheet) shownAlert.dialog.close();
      if (sheet?.kind === 'alert' && shownAlert?.sheet !== sheet) f7ready(() => { if (app.sheet === sheet) showAlert(sheet); });
    });
  });

  /** What an alert says, and the action its Delete button takes. */
  function alertFor({ alert, id }) {
    if (alert !== 'deleteFolder') {
      return { title: 'Delete This Note Forever?', text: 'It cannot be brought back.', action: 'forever' };
    }
    const notes = app.notes.filter(n => n.deleted === null && n.folder === id).length;
    return {
      title: 'Delete “' + folderName(id) + '”?',
      text: notes ? `Its ${notes} note${notes === 1 ? '' : 's'} go to Recently Deleted for ${LIMIT.keepDays} days.`
        : 'The folder is empty.',
      action: 'delete-folder',
    };
  }

  function showAlert(sheet) {
    const { title, text, action } = alertFor(sheet);
    const returnTo = document.activeElement;
    const current = { sheet };
    const escapeCancels = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      current.dialog.close();
    };
    shownAlert = current;
    current.dialog = f7.dialog.create({
      title,
      text,
      destroyOnClose: true,
      buttons: [{ text: 'Cancel' }, { text: 'Delete', color: 'red', strong: true }],
      onClick(_, index) {
        if (index === 1 && app.sheet === sheet) noteAction(action, sheet.id);
      },
      on: {
        open(dialog) {
          // Name the alert by its title; Framework7 draws its buttons as spans.
          const el = dialog.el;
          el.setAttribute('role', 'alertdialog');
          el.setAttribute('aria-modal', 'true');
          el.querySelector('.dialog-title').id = 'notes-alert-title';
          el.setAttribute('aria-labelledby', 'notes-alert-title');
          for (const button of el.querySelectorAll('.dialog-button')) pressable(button);
          document.addEventListener('keydown', escapeCancels);
        },
        opened(dialog) { dialog.el.querySelector('.dialog-button').focus(); },
        close() {
          document.removeEventListener('keydown', escapeCancels);
          if (shownAlert === current) shownAlert = null;
          if (app.sheet === sheet) closeSheet();
        },
        closed() { if (!app.sheet && isShown(returnTo)) returnTo.focus({ preventScroll: true }); },
      },
    });
    current.dialog.open();
  }
</script>

{#each menus as menu (menu.key)}
  <NoteMenu {menu} onGone={() => forget(menu.key)} />
{/each}

<Popup class="notes-folder-form" opened={formOpen} closeOnEscape onPopupOpened={formOpened} onPopupClosed={formClosed}
  aria-labelledby="folder-form-title" role="dialog" aria-modal="true" data-testid="notes-sheet">
  <Page>
    <Navbar>
      {#snippet left()}<Link popupClose tabindex="0">Cancel</Link>{/snippet}
      {#snippet title()}<h2 id="folder-form-title" class="notes-heading">New Folder</h2>{/snippet}
      {#snippet right()}
        <Link class={blocked ? 'disabled' : ''} aria-disabled={blocked ? 'true' : undefined} tabindex={blocked ? -1 : 0}
          onClick={() => addFolder()}><strong>Add</strong></Link>
      {/snippet}
    </Navbar>
    {#if form}
      <form novalidate onsubmit={event => { event.preventDefault(); if (!blocked) void addFolder(); }}>
        <List strong inset class="notes-folder-name">
          <ListInput type="text" label="Name" value={form.name} placeholder="Recipes" clearButton inputId="folder-name"
            onInput={event => editFolderName(event.currentTarget.value)}
            {@attach childAttributes('input', {
              autocomplete: 'off', 'aria-label': 'Folder name', 'aria-describedby': 'folder-error',
              'aria-invalid': error ? 'true' : 'false', 'data-testid': 'notes-folder-name',
            })} />
        </List>
        <BlockFooter id="folder-error" class={error ? 'notes-error' : ''} role="status">{error || 'Folders keep related notes together.'}</BlockFooter>
      </form>
    {/if}
  </Page>
</Popup>
