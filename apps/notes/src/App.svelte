<script>
  import { onMount, untrack } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import Views from 'framework7-svelte/components/views.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { app, start, undo } from './notes.svelte.js';
  import Folders from './Folders.svelte';
  import NoteList from './NoteList.svelte';
  import NoteDetail from './NoteDetail.svelte';
  import Sheets from './Sheets.svelte';
  import { pressable } from './elements.js';

  onMount(start);

  // The passing confirmation is Framework7's Toast, with Undo as its button. The words are also in the status region
  // below, so a screen reader hears them once.
  let toast = null;
  $effect(() => {
    const message = app.toast;
    untrack(() => {
      toast?.close();
      toast = null;
      if (!message) return;
      f7ready(f7 => {
        if (app.toast !== message) return;
        toast = f7.toast.create({
          text: message.text, closeButton: message.undo, closeButtonText: 'Undo', closeTimeout: 4000, destroyOnClose: true,
          on: {
            open(opened) {
              // Framework7 draws Undo as a plain anchor: make it a button the keyboard can reach.
              const button = opened.el.querySelector('.toast-button');
              if (button) pressable(button);
            },
            closeButtonClick() { void undo(); },
            // destroyOnClose deletes the closed instance's params, so it must not be closed again.
            closed(instance) { if (toast === instance) toast = null; },
          },
        });
        toast.open();
      });
    });
  });
</script>

<!-- Framework7's iOS theme, following the device's appearance. The Folders panel docks from 900 points and is a drawer
     below; the notes and the open note are two views side by side from 700, one at a time below. -->
<!-- The collection bar attaches Framework7's scroll listener when it grows
     a large title on rotation, including after its initial pageInit. -->
<F7App navbar={{ collapseLargeTitleOnScroll: false }} theme="ios" darkMode="auto">
  <Folders />
  <div class="panel-backdrop" data-testid="notes-folders-scrim"></div>
  <Views class="notes-columns" data-pane={app.pane} data-testid="notes-workspace">
    <NoteList />
    <NoteDetail />
  </Views>
  <Sheets />
  <p id="toast" class="notes-visually-hidden" role="status">{app.toast?.text ?? ''}</p>
</F7App>
