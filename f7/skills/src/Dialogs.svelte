<script>
  /** What app.prompt holds, drawn with Framework7: a form (Add Skill, Add File, the renames) in a Popup, the prototype's
   *  form sheet; a question (delete, discard) in a Dialog, the prototype's alert. */
  import { untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { f7, f7ready } from 'framework7-svelte/shared/f7.js';
  import { accept, app, closePrompt, editForm, formMessage, submitForm } from './skills.svelte.js';
  import { childAttributes, pressable } from './elements.js';
  import BarVerb from './BarVerb.svelte';

  // ======== the form, kept drawn until its Popup has closed ========
  let form = $state(null);
  $effect(() => {
    if (app.prompt?.kind === 'form' && form !== app.prompt) form = app.prompt;
  });
  const formOpen = $derived(!!form && app.prompt === form);
  let message = $derived(form ? formMessage(form) : '');
  // A check speaks once something was typed; the host's refusal always does.
  let shown = $derived(form ? form.failure || (form.touched && (form.value || form.description?.trim()) ? message : '') : '');
  // The verb and Enter in a field are held back by the same rule.
  let blocked = $derived(!form || form.busy || !!message);

  function formOpened(popup) {
    if (app.prompt !== form) return;
    const input = popup.el.querySelector('input');
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }
  function formClosed() {
    // Closed by Framework7 (rotation, another modal), not by the app: the app forgets the form too.
    if (app.prompt === form) closePrompt();
    if (app.prompt !== form) form = null;
  }
  function formKey(event) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closePrompt();
  }
  function send(event) {
    event?.preventDefault();
    if (!blocked) void submitForm();
  }

  // ======== the questions, each a Framework7 Dialog ========
  let shownQuestion = null;
  $effect(() => {
    const prompt = app.prompt;
    untrack(() => {
      if (shownQuestion && shownQuestion.prompt !== prompt) shownQuestion.dialog.close();
      if (prompt?.kind === 'confirm' && shownQuestion?.prompt !== prompt) {
        f7ready(() => { if (app.prompt === prompt) ask(prompt); });
      }
    });
  });

  function ask(prompt) {
    const current = { prompt };
    const escapeCancels = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (app.prompt === prompt) closePrompt();
    };
    shownQuestion = current;
    current.dialog = f7.dialog.create({
      title: prompt.title,
      text: prompt.text,
      destroyOnClose: true,
      cssClass: 'skills-question',
      buttons: [{ text: prompt.cancel }, { text: prompt.verb, color: 'red', strong: true }],
      onClick(_, index) {
        if (app.prompt !== prompt) return;
        if (index === 1) accept();
        else closePrompt();
      },
      on: {
        open(dialog) {
          // Name the question by its title; Framework7 draws its buttons as spans.
          const el = dialog.el;
          el.setAttribute('role', 'alertdialog');
          el.setAttribute('aria-modal', 'true');
          el.dataset.testid = 'skills-question';
          el.querySelector('.dialog-title').id = 'skills-question-title';
          el.setAttribute('aria-labelledby', 'skills-question-title');
          for (const button of el.querySelectorAll('.dialog-button')) pressable(button);
          document.addEventListener('keydown', escapeCancels, true);
          // Cancel takes focus at once, so a key pressed before the dialog has settled still lands in it.
          el.querySelector('.dialog-button')?.focus({ preventScroll: true });
        },
        close() {
          document.removeEventListener('keydown', escapeCancels, true);
          if (shownQuestion === current) shownQuestion = null;
          // Closed by Framework7 rather than by an answer: the app forgets the question too.
          if (app.prompt === prompt) closePrompt();
        },
      },
    });
    current.dialog.open();
  }
</script>

<Popup class="skills-form" opened={formOpen} closeOnEscape={false} closeByBackdropClick={false} onPopupOpened={formOpened}
  onPopupClosed={formClosed} onkeydown={formKey} role="dialog" aria-modal="true" aria-labelledby="prompt-title"
  data-testid="skills-prompt" id="prompt">
  <Page>
    <Navbar class="skills-navbar">
      {#snippet left()}<Link {@attach pressable} onClick={closePrompt} data-testid="skills-prompt-cancel">Cancel</Link>{/snippet}
      {#snippet title()}<h2 id="prompt-title" class="skills-heading">{form?.title ?? ''}</h2>{/snippet}
      {#snippet right()}
        <BarVerb label={form?.verb ?? ''} {blocked} onPress={send} data-testid="skills-prompt-submit" />
      {/snippet}
    </Navbar>
    {#if form}
      <form novalidate onsubmit={send}>
        <List strong inset dividers class="skills-form-fields">
          <ListInput type="text" label={form.label} value={form.value} inputId="prompt-value" clearButton={false}
            onInput={event => editForm('value', event.currentTarget.value)}
            {@attach childAttributes('input', {
              'aria-label': form.label, 'aria-describedby': 'field-error', 'aria-invalid': shown && form.value ? 'true' : 'false',
              autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', tabindex: 0, 'data-testid': 'skills-prompt-value',
            })} />
          {#if form.description !== null}
            <ListInput type="textarea" label="Description" value={form.description} inputId="prompt-description" resizable
              onInput={event => editForm('description', event.currentTarget.value)}
              {@attach childAttributes('textarea', {
                'aria-label': 'Description', 'aria-describedby': 'field-error',
                'aria-invalid': message.includes('description') ? 'true' : 'false', tabindex: 0,
              })} />
          {/if}
        </List>
        <BlockFooter id="field-error" class={shown ? 'skills-error' : ''} role="alert">{shown}</BlockFooter>
      </form>
    {/if}
  </Page>
</Popup>
