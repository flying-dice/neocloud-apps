import { tick } from 'svelte';
import { f7 } from 'framework7-svelte/shared/f7.js';

/** The window's transient controls: one menu (a Framework7 Popover), one sheet (a Framework7 Popup) and one question (a
 *  Framework7 Dialog) at a time. A menu or a sheet leaves the state only once Framework7 reports it closed, so one
 *  dismissed or replaced while it opens never gets a late transition callback after it is gone. A question is released
 *  as soon as it starts closing, so a second Escape reaches the sheet behind it. */

// Framework7 animates the sheets and the questions unless the person asked for reduced motion.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export const transients = $state({
  // The open menu ({ key, title, entries, target }).
  menu: null,
  // The open sheet: { key, kind, cancel, opener, opened?, closing?, focusAfterClose? } from the moment it is asked for
  // until Framework7 reports it closed. The window behind it is inert all that time. It is `opened` once its opening
  // transition has ended and `closing` from the start of its close transition. `cancel` is the sheet's own Cancel (it
  // may ask first). A change that ends before the sheet has gone sets `focusAfterClose` to the id that takes focus once
  // it has, in place of `opener`.
  sheet: null,
  // A question is open: everything behind it is inert.
  asking: false,
});

let transientKey = 0;
/** The open sheet's Framework7 Popup and the open question's Framework7 Dialog. */
let sheetPopup = null;
let question = null;

/** Can the control take focus: still in the page, drawn and visible (the closed sidebar overlay is hidden, not removed)?
 *  Safari before 17.4 has no checkVisibility. */
export const focusable = control => control?.isConnected && (control.checkVisibility
  ? control.checkVisibility({ visibilityProperty: true })
  : control.getClientRects().length > 0 && getComputedStyle(control).visibility !== 'hidden');

/** Give focus back to the control that opened a menu, sheet or question, unless the person has already moved it: focus
 *  is still on the page, in the closed control, or in another Framework7 modal on its way out (the question that
 *  discarded the sheet). */
export function returnFocus(opener, transient) {
  const active = document.activeElement;
  const lost = !active || active === document.body || transient?.contains(active) || active.closest('.modal-out');
  if (focusable(opener) && lost) opener.focus({ preventScroll: true });
}

/** A menu of `entries` ({ label, glyph?, checked?, danger?, run }) opened from `target`; a second menu replaces the
 *  first. A menu with checked entries is a single choice. */
export function openMenu(title, entries, target) {
  transients.menu = { key: ++transientKey, title, entries, target };
}

export function forgetMenu(key) {
  if (transients.menu?.key === key) transients.menu = null;
}

/** Close the open menu at once, as when the window crosses a breakpoint. A menu asked for but not yet open never
 *  opens. */
export function closeMenu() {
  if (transients.menu) transients.menu.dismissed = true;
  f7?.popover.close('.ct-menu.modal-in', false);
}

/** Open a sheet of `kind` from `opener`, which gets focus back when it closes. `cancel` answers its Cancel and Escape. */
export function openSheet(kind, opener, cancel) {
  if (transients.sheet) return false;
  transients.sheet = { key: ++transientKey, kind, cancel, opener };
  return true;
}

export const sheetOpen = kind => transients.sheet?.kind === kind && !transients.sheet.closing;

/** Sheet.svelte hands over its Popup while it is in the page. */
export function registerSheet(popup) {
  sheetPopup = popup;
}

export function sheetOpened(key) {
  if (transients.sheet?.key === key) transients.sheet.opened = true;
}

export function sheetClosing(key) {
  if (transients.sheet?.key === key) transients.sheet.closing = true;
}

/** The sheet has closed and leaves the page. Once the window behind is no longer inert, focus goes to the id a change
 *  asked for, or back to the control that opened the sheet. */
export async function sheetClosed(key, popup) {
  if (transients.sheet?.key !== key) return;
  const { opener, focusAfterClose } = transients.sheet;
  sheetPopup = null;
  transients.sheet = null;
  await tick();
  if (focusAfterClose) document.getElementById(focusAfterClose)?.focus();
  else returnFocus(opener, popup);
}

/** The longest a close transition may run before the sheet is taken as closed: Framework7's iOS popup slides for
 *  400 ms. */
const sheetCloseLimit = 1000;

/** Close the sheet of `kind`. Asked for before its Popup is in the page, it never opens. Still opening, it leaves at
 *  once: a close that starts before a frame has drawn the opening runs no transition, so no transitionend would ever end
 *  it. Once open it slides away, and a slide whose end is never reported is finished after `sheetCloseLimit`. `focusId`
 *  takes focus once it has gone, in place of the control that opened it. */
export function closeSheet(kind, focusId) {
  const open = transients.sheet;
  if (!open || open.kind !== kind || open.closing) return;
  if (focusId) open.focusAfterClose = focusId;
  if (!sheetPopup) {
    void sheetClosed(open.key, null);
    return;
  }
  const popup = sheetPopup;
  const animate = Boolean(open.opened) && !reducedMotion.matches;
  popup.close(animate);
  if (animate) {
    // Framework7's own end of a close: the popup leaves and reports itself closed.
    setTimeout(() => { if (transients.sheet?.key === open.key) popup.onClosed(); }, sheetCloseLimit);
  }
}

/** Cancel the open sheet, as its Cancel does (asking first when something was typed). */
export function cancelSheet() {
  const open = transients.sheet;
  if (!open || open.closing || question) return;
  open.cancel();
}

const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** A question in a Framework7 Dialog, as the prototype's alert: the safe choice first, and focused, then the action in
 *  red (decision 004). Escape, or a choice, closes it; `then` runs once the action is chosen and may return the change's
 *  promise. Focus goes back to `invoker` at once for the safe choice and once that promise settles for the action, so
 *  a refused change that keeps its sheet open returns it too; a sheet the action closes returns focus itself. */
export function ask(invoker, title, message, cancel, action, then) {
  if (question) return;
  let confirmed = false;
  const dialog = f7.dialog.create({
    title: escapeHtml(title), text: escapeHtml(message), cssClass: 'ct-question', destroyOnClose: true,
    animate: !reducedMotion.matches,
    buttons: [{ text: escapeHtml(cancel) }, { text: escapeHtml(action), strong: true, color: 'red', onClick: () => { confirmed = true; } }],
    on: {
      close() {
        // The question is answered: the dialog on its way out is no longer the open one.
        delete dialog.el.dataset.testid;
        question = null;
        transients.asking = false;
        // Focus goes back to the control that asked once the window behind is no longer inert: at once for the safe choice,
        // and once the action has settled for the action, so a change that fails and keeps its sheet open (Remove recipe
        // refused) returns it too. A sheet the action closed returns focus itself.
        void Promise.resolve(confirmed ? then() : undefined).finally(async () => {
          await tick();
          if (!invoker?.closest('.modal-out')) returnFocus(invoker, dialog.el);
        });
      },
    },
  });
  const cancelButton = describeQuestion(dialog.el);
  question = { dialog, dismiss: () => dialog.close(!reducedMotion.matches) };
  transients.asking = true;
  dialog.open();
  cancelButton.focus();
}

/** Framework7 draws a dialog without its alert-dialog semantics: name it by its title and question, and give it and its
 *  two buttons their test IDs. Returns the safe choice's button. */
function describeQuestion(element) {
  const [cancelButton, actionButton] = element.querySelectorAll('.dialog-button');
  element.dataset.testid = 'confirmation';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-modal', 'true');
  element.querySelector('.dialog-title').id = 'confirm-title';
  element.querySelector('.dialog-text').id = 'confirm-copy';
  element.setAttribute('aria-labelledby', 'confirm-title');
  element.setAttribute('aria-describedby', 'confirm-copy');
  for (const button of [cancelButton, actionButton]) button.type = 'button';
  cancelButton.dataset.testid = 'cancel-confirmation';
  actionButton.dataset.testid = 'confirm-action';
  return cancelButton;
}

/** Escape closes the open menu, otherwise answers the open question with its safe choice, otherwise cancels the open
 *  sheet. Returns whether it was taken. */
export function escapeTransient(event) {
  // The open menu takes its own Escape. One pressed before it has taken focus closes it here.
  if (transients.menu) {
    event.preventDefault();
    closeMenu();
    return true;
  }
  if (question) {
    event.preventDefault();
    question.dismiss();
    return true;
  }
  if (transients.sheet) {
    event.preventDefault();
    cancelSheet();
    return true;
  }
  return false;
}
