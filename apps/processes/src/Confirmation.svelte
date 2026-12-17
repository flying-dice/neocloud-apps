<script>
  import { tick, untrack } from 'svelte';
  import { f7, f7ready } from 'framework7-svelte/shared/f7.js';
  import { answerConfirmation, app } from './processes.svelte.js';
  import { displayName } from './process.js';
  import { isShown } from './focus.js';
  import { pressable } from './elements.js';

  /** Every ending is confirmed in a Framework7 Dialog that names the process and PID (decision 003). Cancel leads and
   *  the confirming answer trails. Force Terminate's confirm is red, with Cancel bold and holding the focus, so Return
   *  cancels; Terminate's confirm is the bold one and holds the focus. Escape cancels. */
  let shown = null;
  $effect(() => {
    const choice = app.confirmation;
    untrack(() => {
      if (shown && shown.choice !== choice) shown.dialog.close();
      if (choice && shown?.choice !== choice) f7ready(() => { if (app.confirmation === choice) show(choice); });
    });
  });

  function show(choice) {
    const force = choice.how === 'force-terminate';
    const action = force ? 'Force Terminate' : 'Terminate';
    const returnTo = document.activeElement;
    const current = { choice, answered: false };
    const answer = confirmed => {
      if (current.answered) return;
      current.answered = true;
      current.finished = answerConfirmation(confirmed);
    };
    const keys = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      current.dialog.close();
    };
    shown = current;
    current.dialog = f7.dialog.create({
      title: action + ' ' + displayName(choice.target) + '?',
      text: 'PID ' + choice.target.pid + '. ' + (force
        ? 'This stops the process immediately. It cannot save its work and this cannot be undone.'
        : 'The process may save its work before quitting, or ignore the request.'),
      destroyOnClose: true,
      buttons: [{ text: 'Cancel', strong: force }, { text: action, color: force ? 'red' : undefined, strong: !force }],
      onClick(_, index) { if (app.confirmation === choice) answer(index === 1); },
      on: {
        open(dialog) {
          // An alert named by its title and described by its text; Framework7 draws the buttons as spans.
          const el = dialog.el;
          el.setAttribute('role', 'alertdialog');
          el.setAttribute('aria-modal', 'true');
          el.dataset.testid = 'confirmation';
          el.dataset.force = String(force);
          el.querySelector('.dialog-title').id = 'confirm-title';
          el.querySelector('.dialog-text').id = 'confirm-copy';
          el.setAttribute('aria-labelledby', 'confirm-title');
          el.setAttribute('aria-describedby', 'confirm-copy');
          const [cancel, confirm] = el.querySelectorAll('.dialog-button');
          cancel.dataset.testid = 'cancel-confirmation';
          confirm.dataset.testid = 'confirm-action';
          for (const button of [cancel, confirm]) pressable(button);
          document.addEventListener('keydown', keys, true);
          // Focus moves in as the alert appears, so a key pressed during its transition already answers it.
          (force ? cancel : confirm).focus({ preventScroll: true });
        },
        close() {
          document.removeEventListener('keydown', keys, true);
          if (shown === current) shown = null;
          answer(false);
        },
        async closed() {
          await tick();
          if (app.confirmation || app.selected?.id !== choice.target.id) return;
          if (isShown(returnTo) && !returnTo.disabled) {
            returnTo.focus({ preventScroll: true });
            return;
          }
          const heading = document.getElementById('inspector-title');
          if (!isShown(heading)) return;
          heading.focus({ preventScroll: true });
          // The dialog can close before the provider replies. Respect any navigation during that wait.
          await current.finished;
          await tick();
          if (document.activeElement === heading && app.selected?.id === choice.target.id &&
              !app.confirmation && isShown(returnTo) && !returnTo.disabled) {
            returnTo.focus({ preventScroll: true });
          }
        },
      },
    });
    current.dialog.open();
  }
</script>
