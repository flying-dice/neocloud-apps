<script>
  import { onMount, tick, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { closeInfo, forgetSheet, infoState, reducedMotion, ui } from './terminal.svelte.js';

  /** The Session sheet (story 014) in a Framework7 Popup: what the window runs in, read only, with Done. It opens when
   *  mounted and closes once the window no longer asks for it; the window forgets it only once Framework7 reports it
   *  closed, so a sheet dismissed or reopened while it opens or closes never gets a late callback. */
  let { sheet } = $props();
  const key = untrack(() => sheet.key);
  const animate = !reducedMotion.matches;
  // Framework7's iOS popup slides for 400 ms: a slide away whose end is never reported is taken as finished after this.
  const closeLimit = 1000;

  let popupRef;
  // A sheet sliding away shows nothing and holds no focus; Session asked for meanwhile waits for a fresh popup.
  let closed = $state(false);
  // Framework7 has reported the opening finished.
  let shown = false;

  onMount(() => {
    f7ready(() => {
      if (!closed) popupRef.instance().open(animate);
    });
  });
  $effect(() => {
    if (!ui.info) untrack(close);
  });

  /** Never opened, the sheet is forgotten at once. Still opening, it leaves without a transition: a close that starts
   *  before a frame has drawn the opening runs none, so no transitionend would ever end it. Open, it slides away, and a
   *  slide whose end is never reported is finished after `closeLimit`. */
  function close() {
    if (closed) return;
    closed = true;
    const live = popupRef?.instance();
    if (!live?.opened) {
      forgetSheet(key);
      return;
    }
    const slide = shown && animate;
    live.close(slide);
    if (slide) setTimeout(() => { if (ui.sheet?.key === key) live.onClosed(); }, closeLimit);
  }

  async function onOpened() {
    shown = true;
    if (ui.sheet?.key !== key || closed) return;
    ui.sheet.open = true;
    await tick();
    // Done is the sheet's one action.
    if (!closed) document.getElementById('terminal-done')?.focus({ preventScroll: true });
  }

  function onClose() {
    closed = true;
    if (ui.sheet?.key === key) ui.sheet.open = false;
  }

  const rows = $derived([
    ['Shell', ui.scope?.shell ?? 'Set by the operator', 'terminal-shell'],
    ['Started in', ui.scope?.directory ?? 'Set by the operator', 'terminal-directory'],
    ['Terminal', 'xterm-256color'],
    ['Size', ui.size, 'terminal-size'],
    ['Scrollback', '5,000 lines'],
    ['Status', infoState(), 'terminal-info-state'],
  ]);
</script>

<Popup bind:this={popupRef} {animate} class="tm-sheet" role="dialog" aria-modal="true" aria-labelledby={closed ? undefined : 'info-title'}
  data-testid={closed ? undefined : 'terminal-session-sheet'} swipeToClose={false} closeByBackdropClick={false}
  onPopupOpened={onOpened} onPopupClose={onClose} onPopupClosed={() => forgetSheet(key)}>
  {#if !closed}
    <div class="tm-sheet-ground">
      <Navbar outline={false} class="nc-centered">
        {#snippet title()}<h2 id="info-title" class="tm-sheet-title">Session</h2>{/snippet}
        {#snippet right()}
          <Link role="button" id="terminal-done" class="tm-strong" data-testid="terminal-done" onclick={closeInfo}>Done</Link>
        {/snippet}
      </Navbar>
      <div class="tm-sheet-body">
        <BlockTitle class="tm-section-title">This session</BlockTitle>
        <List strong inset dividers>
          {#each rows as [name, value, testid] (name)}
            <ListItem title={name}>
              {#snippet after()}<span data-testid={testid}>{value}</span>{/snippet}
            </ListItem>
          {/each}
        </List>
        <BlockFooter>Closing the window ends the session.</BlockFooter>
      </div>
    </div>
  {/if}
</Popup>
