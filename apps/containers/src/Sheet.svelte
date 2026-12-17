<script>
  import { onMount, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import {
    reducedMotion, registerSheet, sheetClosed, sheetClosing, sheetOpened, transients,
  } from './transients.svelte.js';

  /** A form sheet in a Framework7 Popup: Cancel, the title and the sheet's action in its bar over the grouped canvas.
   *  It opens once Framework7 is ready, unless it was cancelled first, and leaves the page once Framework7 reports it
   *  closed. `focus` names the field that takes focus once it has opened. */
  let { id, title: heading, testid, focus, left, right, children, class: className = '' } = $props();
  const key = untrack(() => transients.sheet.key);
  const animate = !reducedMotion.matches;

  let popup;
  let closed = false;

  onMount(() => {
    f7ready(() => {
      // A sheet cancelled before Framework7 was ready never opens.
      if (closed || transients.sheet?.key !== key) return;
      registerSheet(popup.instance());
      popup.instance().open(animate);
    });
  });

  function opened() {
    sheetOpened(key);
    // Keyboard navigation may have already moved focus during the opening transition.
    const dialog = popup.instance().el;
    if (document.activeElement === dialog || !dialog.contains(document.activeElement)) {
      dialog.querySelector(focus)?.focus();
    }
  }

  function closing() {
    closed = true;
    sheetClosing(key);
  }
</script>

<Popup bind:this={popup} {animate} closeByBackdropClick={false} swipeToClose={false} class={'ct-sheet ' + className} {id}
  data-testid={testid} role="dialog" aria-modal="true" aria-labelledby={id + '-title'} inert={transients.asking}
  onPopupOpened={opened} onPopupClose={closing} onPopupClosed={() => sheetClosed(key, popup.instance()?.el)}>
  <Page pageContent={false}>
    <Navbar outline={false} class="nc-centered" {left} {right}>
      {#snippet title()}<h2 id={id + '-title'} class="ct-heading">{heading}</h2>{/snippet}
    </Navbar>
    <PageContent>{@render children()}</PageContent>
  </Page>
</Popup>
