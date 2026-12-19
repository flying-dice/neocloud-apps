<script>
  import { tick } from 'svelte';

  /**
   * A modal sheet (Contacts' New Contact, Settings' Info): presented while `open`, dismissed by the kit when `open`
   * turns false, then `onclosed()` once it has gone (unmount it then). A swipe or a tap outside that dismisses it calls
   * `ondismiss()` first, so the app can cancel what the sheet was doing. Put a NavigationStack of Screens inside.
   *
   * `style`: formSheet (a centred card on iPad; the default) or pageSheet.
   */
  let { open = true, style = 'formSheet', ondismiss, onclosed, children, ...rest } = $props();

  let sheet;
  let closing = false;

  $effect(() => {
    if (open || closing) return;
    closing = true;
    if (sheet?.presented) sheet.dismiss();
    else finish();
  });

  function dismissed() {
    if (!closing) {
      closing = true;
      ondismiss?.();
    }
    finish();
  }

  /** After the kit's dismissal: report the sheet closed, then restore the tint the kit dimmed behind it. A sheet
   *  dismissed from code leaves its presenter dimmed (a kit issue), so it is put back once nothing is presented. */
  function finish() {
    const presenter = sheet?.parentElement?.querySelector('ui-split-view-controller, ui-navigation-controller, ui-tab-bar-controller');
    setTimeout(async () => {
      onclosed?.();
      await tick();
      if (presenter && !document.querySelector('ui-sheet[presented], ui-alert-controller[presented]')) presenter.tintAdjustmentMode = 'automatic';
    }, 50);
  }
</script>

<ui-sheet bind:this={sheet} presented modal-presentation-style={style} detents="large" ondidDismiss={dismissed} {...rest}>
  {@render children?.()}
</ui-sheet>
