<script>
  import { attrs } from '@neocloud/kit/patterns/attrs.js';
  import { buildMenu } from '@neocloud/kit/patterns/menus.js';
  import { canDictate, dictate } from '@neocloud/kit/patterns/dictation.js';

  /**
   * The message composer at the foot of a conversation, as iOS 18 Messages: a round grey + (its `menu` of options, such
   * as attachments or an agent's effort) beside a capsule field with a hairline border; the blue send arrow appears in
   * the field once there is text, and Stop replaces it while `working`.
   *
   * `value`, `placeholder`, `oninput(text)`, `onsend()`, `onstop()`, `disabled`.
   * `menu`: the + button's pull-down (menus.js: actions, checked choices and submenus, such as attachments, an
   *   agent's effort and its permission mode); `menuLabel` its accessible name; `menuDisabled` when it differs from
   *   `disabled` (a chat's settings can change while nothing can be sent).
   * `dictation`: the grey microphone in the empty field, as Messages. Tapping it dictates into the field (the
   *   browser's speech recognition), or calls `ondictate()` when given; it turns red while listening.
   * `attachments`: [{ id, title }] shown as chips above the field, each with ✕ (`onremove(attachment)`).
   * `error`: a line in red under the composer (`ondictateerror(message)` reports dictation's).
   */
  let { value = '', placeholder = 'Message', oninput = undefined, onsend = undefined, onstop = undefined, working = false, disabled = false,
    menu = undefined, menuLabel = 'More', menuDisabled = undefined, dictation = false, ondictate = undefined, attachments = [], onremove = undefined, error = '',
    testids = {}, class: className = '', ...rest } = $props();

  const plus = options => button => {
    if (!options) return;
    button.showsMenuAsPrimaryAction = true;
    button.menu = buildMenu(options);
  };

  // Dictation appends what is heard to what was already typed.
  let listening = $state(null);
  let dictationError = $state('');
  function toggleDictation() {
    if (ondictate) return ondictate();
    if (listening) { listening(); listening = null; return; }
    const before = value ? value.replace(/\s*$/, ' ') : '';
    dictationError = '';
    listening = dictate({
      onresult: text => oninput?.(before + text),
      onend: () => { listening = null; },
      onerror: message => { dictationError = message; },
    });
  }

  /** The field's text and edits; Return sends. Text is written into the field only when it is cleared (after sending) or
   *  while the person isn't typing in it, so their typing is never reset. */
  const field = text => element => {
    // Cleared after sending, or changed from outside while the person isn't typing in it.
    if ((text === '' || !element.matches(':focus-within')) && element.text !== text) element.text = text;
    const changed = event => oninput?.(event.detail?.text ?? element.text ?? '');
    const submit = () => onsend?.();
    element.addEventListener('editingChanged', changed);
    element.addEventListener('primaryActionTriggered', submit);
    return () => {
      element.removeEventListener('editingChanged', changed);
      element.removeEventListener('primaryActionTriggered', submit);
    };
  };
</script>

<div class={['composer', className]} {...rest}>
  {#if attachments.length}
    <ul class="attachments" aria-label="Attachments">
      {#each attachments as attachment (attachment.id)}
        <li><nc-image-view image="paperclip" aria-hidden="true"></nc-image-view><span>{attachment.title}</span>
          <button type="button" aria-label={`Remove ${attachment.title}`} onclick={() => onremove?.(attachment)}>✕</button></li>
      {/each}
    </ul>
  {/if}
  {#if menu}
    <nc-button class="plus" {@attach attrs({ configuration: 'gray' })} image="plus" tint-color="secondaryLabel" corner-style="capsule" aria-label={menuLabel}
      disabled={(menuDisabled ?? disabled) || undefined} data-testid={testids.menu} {@attach plus(menu)}></nc-button>
  {/if}
  <!-- Not dimmed while working: Stop is in it, and still works when nothing can be sent. -->
  <div class="field" class:disabled={disabled && !working}>
    <nc-text-field border-style="none" {placeholder} return-key-type="send" aria-label={disabled ? placeholder : 'Message'}
      disabled={disabled || undefined} data-testid={testids.field} {@attach field(value)}></nc-text-field>
    {#if working}
      <nc-button class="send" {@attach attrs({ configuration: 'filled' })} image="square.fill" corner-style="capsule" button-size="mini"
        aria-label="Stop" data-testid={testids.stop} onprimaryActionTriggered={() => onstop?.()}></nc-button>
    {:else if value.trim() && !disabled}
      <nc-button class="send" {@attach attrs({ configuration: 'filled' })} image="arrow.up" corner-style="capsule" button-size="mini"
        aria-label="Send" data-testid={testids.send} onprimaryActionTriggered={() => onsend?.()}></nc-button>
    {:else if dictation && (ondictate || canDictate())}
      <!-- The mic stays while the composer is off (Messages before a recipient is chosen), dimmed with it. -->
      <nc-button class="mic" image="microphone.fill" disabled={disabled || undefined} tint-color={listening ? 'systemRed' : 'systemGray'}
        aria-label={listening ? 'Stop Dictating' : 'Dictate'} aria-pressed={listening ? 'true' : 'false'} data-testid={testids.dictate}
        onprimaryActionTriggered={toggleDictation}></nc-button>
    {/if}
  </div>
  {#if error || dictationError}<p class="error" role="alert">{error || dictationError}</p>{/if}
</div>

<style>
  /* The kit has no composer; this is Messages' at iOS 18 sizes: a grey 36 pt + and a 36 pt capsule with a hairline, on
     the conversation's own ground (no bar behind it). */
  .composer { flex-wrap: wrap; }
  .attachments { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0 0 2px 44px; list-style: none; }
  .attachments li { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 3px 4px 3px 8px; border-radius: 8px;
    font: var(--nc-font-footnote); color: var(--nc-color-label); background: var(--nc-color-secondary-system-background, #f2f2f7); }
  .attachments li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .attachments nc-image-view { width: 13px; height: 13px; flex: none; color: var(--nc-color-secondary-label); }
  .attachments button { border: 0; background: none; padding: 0 4px; font: inherit; color: var(--nc-color-secondary-label); cursor: pointer; }
  .error { flex-basis: 100%; margin: 0; padding: 0 0 0 44px; font: var(--nc-font-footnote); color: var(--nc-color-system-red); }
  /* The screen's content already ends at the bottom safe area, so the composer sits on it; its ground is drawn on down
     over the home indicator's strip, so text scrolling beneath doesn't show there. */
  /* 6 above a home indicator (the safe area adds the rest), else 12 below as at the sides: a home-button iPad. The
     device's own inset counts too, since the window zeroes its variable while the keyboard is up. */
  .composer { position: sticky; bottom: 0; z-index: 1; margin-top: auto; display: flex; align-items: flex-end; gap: 8px;
    padding: 6px 12px max(6px, calc(12px - max(var(--nc-safe-area-bottom, 0px), env(safe-area-inset-bottom, 0px))));
    background: var(--nc-color-system-background);
    box-shadow: 0 var(--nc-safe-area-bottom, 0px) 0 var(--nc-color-system-background); }
  .plus { --nc-button-size: 36px; flex: none; width: 36px; height: 36px; }
  .field { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 4px 0 14px;
    border: 1px solid var(--nc-color-opaque-separator, #c6c6c8); border-radius: 18px; box-sizing: border-box; }
  .field nc-text-field { flex: 1; min-width: 0; }
  .field.disabled { opacity: 0.5; }
  .send, .mic { flex: none; width: 28px; height: 28px; }
</style>
