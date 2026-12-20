<script>
  import { onMount, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import Actions from 'framework7-svelte/components/actions.svelte';
  import ActionsGroup from 'framework7-svelte/components/actions-group.svelte';
  import ActionsLabel from 'framework7-svelte/components/actions-label.svelte';
  import ActionsButton from 'framework7-svelte/components/actions-button.svelte';
  import Popover from 'framework7-svelte/components/popover.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { activate, inner, row, showModal, space } from './controls.js';
  import {
    add, app, askDelete, cancelDelete, cancelSheet, can, closeMore, closeSheet, copyAccount, edit, keepEditing, ready,
    remove, selected,
  } from './keychain.svelte.js';

  // The sheet keeps drawing its last fields while it slides away.
  let draft = $state();
  $effect(() => { if (app.sheet) draft = app.sheet; });
  const sheet = $derived(app.sheet ?? draft);

  // The alert keeps naming the item it asked about while it fades, even once that item is gone.
  let asked = $state();
  $effect(() => { if (app.confirmDelete && selected()) asked = selected(); });

  const fields = [['service', 'Service', 'router.home'], ['account', 'Account', 'admin'], ['password', 'Password', 'Optional']];

  /**
   * Framework7 modals follow the app's state: `wanted` says whether the modal (a component, or a Dialog instance)
   * should be up, and a Popover opens on the control with `targetId`. A close the app's state makes is not the
   * person's answer, so each modal's close handler acts only while the state still wants it up: then the person
   * dismissed it, by its backdrop.
   */
  function follow(modal, wanted, targetId) {
    untrack(() => f7ready(() => {
      const target = targetId ? document.getElementById(targetId) : undefined;
      if (wanted && targetId && !target) return;
      showModal(modal?.instance?.() ?? modal, wanted, ...(target ? [target] : []));
    }));
  }

  // ---- The New Item sheet: a Framework7 Popup, opened by state (stories 006-008) ----

  let sheetPopup;
  $effect(() => follow(sheetPopup, !!app.sheet));

  function sheetClosed() {
    // A new sheet may already be opening when the previous animation finishes.
    if (!app.sheet) draft = undefined;
  }

  function sheetOpened() {
    // The sheet opens on its first field, unless the person has already moved into it.
    if (app.sheet && !document.querySelector('.kc-sheet')?.contains(document.activeElement)) {
      document.getElementById('add-service-field')?.focus({ preventScroll: true });
    }
  }

  function submitOnEnter(event) {
    if (event.key !== 'Enter' || event.isComposing || event.target.tagName !== 'INPUT') return;
    event.preventDefault();
    void add();
  }

  // ---- The discard question: Actions on a phone, a Popover on Cancel from 700 ----

  const discarding = $derived(!!app.sheet?.discarding);
  // Crossing 700 swaps one surface for the other and keeps the question.
  const discardSheetWanted = $derived(discarding && app.compact);
  const discardPopoverWanted = $derived(discarding && !app.compact);
  let discardActions;
  let discardPopover;
  $effect(() => follow(discardActions, discardSheetWanted));
  $effect(() => follow(discardPopover, discardPopoverWanted, 'add-cancel'));

  function focusDiscard() {
    if (discarding) document.getElementById('discard-changes')?.focus({ preventScroll: true });
  }

  // ---- The item's More menu: a Framework7 Popover on the ••• button ----

  let morePopover;
  let menu = $state();
  const menuItems = () => [...menu.querySelectorAll('[role="menuitem"]')];
  $effect(() => follow(morePopover, app.more, 'detail-more'));

  function menuKey(event) {
    const list = menuItems();
    const at = list.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && list.length) {
      event.preventDefault();
      list[(at + step + list.length) % list.length].focus();
    }
  }

  function chooseFromMenu(action) {
    if (!app.more) return;
    closeMore(action === 'copy');
    if (action === 'copy') void copyAccount();
    else askDelete(document.getElementById('detail-more'));
  }

  // ---- The delete alert: Framework7's Dialog on Keychain's own markup, so the item's names stay text ----

  let alertEl = $state();
  let deleteDialog;
  const alertWanted = $derived(app.confirmDelete && !!selected());

  onMount(() => {
    f7ready(f7 => {
      deleteDialog = f7.dialog.create({
        el: alertEl,
        on: {
          opened: () => {
            // Focus the safe answer once the alert is up, unless the person has already answered it.
            if (app.confirmDelete) alertEl.querySelector('[data-testid="delete-cancel"]')?.focus({ preventScroll: true });
          },
          close: () => { if (alertWanted) cancelDelete(); },
        },
      });
      // The effect below first ran before this Dialog existed.
      follow(deleteDialog, alertWanted);
    });
    return () => deleteDialog?.destroy();
  });
  $effect(() => follow(deleteDialog, alertWanted));
</script>

<Popup bind:this={sheetPopup} class="kc-sheet" closeByBackdropClick={false} closeOnEscape={false} swipeToClose={false}
  role="dialog" aria-modal="true" aria-labelledby="new-item-title" data-testid="add-sheet" onPopupOpened={sheetOpened} onPopupClosed={sheetClosed}>
  {#if sheet}
    <!-- The prototype's New Item sheet: Cancel, New Item and Add in its bar, the three fields on one island and the
         refusal or the adopt note under it. -->
    <Page inert={app.sheet?.discarding || !app.sheet}>
      <!-- A disabled Framework7 Link replaces its tabindex with -1 and sets aria-disabled itself, so Cancel while an
           add is in progress and Add before Service and Account leave the Tab order and are announced disabled.
           The keyboard and disabled_areas checks assert both. -->
      <Navbar class="kc-bar">
        {#snippet left()}
          <Link role="button" tabindex="0" disabled={sheet.busy} data-testid="add-cancel" id="add-cancel" onkeydown={space}
            onclick={cancelSheet}>Cancel</Link>
        {/snippet}
        {#snippet title()}<h2 id="new-item-title">New Item</h2>{/snippet}
        {#snippet right()}
          {#if sheet.busy}
            <span role="status" aria-label="Adding" data-testid="adding"><Preloader size={20} /></span>
          {:else}
            <Link role="button" tabindex="0" class="kc-strong" disabled={!ready()} data-testid="add-confirm" onkeydown={space}
              onclick={() => void add()}>Add</Link>
          {/if}
        {/snippet}
      </Navbar>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="kc-sheet-form" onkeydown={submitOnEnter}>
        <List strong inset dividers class="kc-fields">
          {#each fields as [name, label, placeholder] (name)}
            <ListInput {label} inputId={'add-' + name + '-field'} {name} type={name === 'password' ? 'password' : 'text'}
              {placeholder} disabled={sheet.busy} value={sheet[name]} autocomplete="off" autocapitalize="off" spellcheck="false"
              maxlength={name === 'password' ? 4100 : 300}
              {@attach inner('input', {
                'aria-invalid': name === 'password' && !!sheet.error,
                'aria-describedby': 'new-item-footer',
                'data-testid': 'add-' + name,
              }, { input: event => edit(name, event.target.value) })} />
          {/each}
        </List>
        <BlockFooter id="new-item-footer" class={sheet.error && !sheet.busy ? 'kc-error' : ''} role="status" data-testid="add-footer">
          {sheet.busy ? 'Adding. The keychain may ask you to allow this.'
            : sheet.error || 'Leave the password empty for an item the keychain already has.'}
        </BlockFooter>
      </div>
    </Page>
  {/if}
</Popup>

<!-- Cancel with typing asks first (story 008), the destructive answer first. The prototype asks with an action sheet
     on a phone and a popover on Cancel from 700 up. Framework7 turns Actions into a popover only from its own button
     list, so the wider layout is a Popover with the same two answers as a menu list. -->
<Actions bind:this={discardActions} class="kc-discard" closeOnEscape={false} role="dialog" aria-modal="true"
  aria-labelledby="discard-title" data-testid={app.compact ? 'discard-sheet' : undefined}
  onActionsClose={() => { if (discardSheetWanted) keepEditing(); }} onActionsOpened={focusDiscard}>
  {#if app.compact}
    <ActionsGroup>
      <ActionsLabel><span id="discard-title">Discard this item?</span></ActionsLabel>
      <ActionsButton id="discard-changes" color="red" close={false} role="button" tabindex="0" data-testid="discard-changes"
        onclick={closeSheet} onkeydown={event => activate(event, closeSheet)}>Discard Changes</ActionsButton>
    </ActionsGroup>
    <ActionsGroup>
      <ActionsButton strong close={false} role="button" tabindex="0" data-testid="keep-editing" onclick={() => keepEditing()}
        onkeydown={event => activate(event, keepEditing)}>Keep Editing</ActionsButton>
    </ActionsGroup>
  {/if}
</Actions>

<Popover bind:this={discardPopover} class="kc-discard kc-discard-popover" closeOnEscape={false} role="dialog"
  aria-modal="true" aria-labelledby="discard-title" data-testid={app.compact ? undefined : 'discard-sheet'}
  onPopoverClose={() => { if (discardPopoverWanted) keepEditing(); }} onPopoverOpened={focusDiscard}>
  {#if !app.compact}
    <p class="kc-discard-title" id="discard-title">Discard this item?</p>
    <List menuList dividers>
      <ListItem link="#" title="Discard Changes" class="kc-destructive"
        {@attach row({ id: 'discard-changes', 'data-testid': 'discard-changes' }, closeSheet)} />
      <ListItem link="#" title="Keep Editing" {@attach row({ 'data-testid': 'keep-editing' }, keepEditing)} />
    </List>
  {/if}
</Popover>

<Popover bind:this={morePopover} class="kc-more" closeOnEscape={false} onPopoverClose={() => { if (app.more) closeMore(false); }}
  onPopoverOpened={() => menuItems()[0]?.focus({ preventScroll: true })}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div role="menu" aria-label="More for item" tabindex="-1" bind:this={menu} onkeydown={menuKey} data-testid="more-menu">
    <List menuList dividers>
      <ListItem link="#" title="Copy Account"
        {@attach row({ role: 'menuitem', 'data-testid': 'more-copy' }, () => chooseFromMenu('copy'))}>
        {#snippet after()}<Icon f7="doc_on_doc" size={20} aria-hidden="true" />{/snippet}
      </ListItem>
      {#if can('delete')}
        <ListItem link="#" title="Delete Item" class="kc-destructive"
          {@attach row({ role: 'menuitem', 'data-testid': 'more-delete' }, () => chooseFromMenu('delete'))}>
          {#snippet after()}<Icon f7="trash" size={20} aria-hidden="true" />{/snippet}
        </ListItem>
      {/if}
    </List>
  </div>
</Popover>

<!-- Framework7 opens and closes this alert (Dialog's `el`); Keychain draws it so the service and account stay text. -->
<div class="dialog dialog-buttons-2 kc-alert" bind:this={alertEl} role="alertdialog" aria-modal="true"
  aria-labelledby="delete-title" aria-describedby="delete-message" data-testid="delete-alert">
  <div class="dialog-inner">
    {#if asked}
      <h2 class="dialog-title" id="delete-title">Delete {asked.service}?</h2>
      <p class="dialog-text" id="delete-message">
        The password of {asked.account} is deleted from the keychain of this machine, for every program that uses it. This can’t be undone.
      </p>
    {/if}
  </div>
  <div class="dialog-buttons">
    <button type="button" class="button button-round button-large button-tonal dialog-button" tabindex="0"
      data-testid="delete-cancel" onclick={() => cancelDelete()}>Cancel</button>
    <button type="button" class="button button-round button-large button-tonal color-red dialog-button" tabindex="0"
      data-testid="delete-confirm" onclick={() => app.confirmDelete && void remove()}>Delete</button>
  </div>
</div>
