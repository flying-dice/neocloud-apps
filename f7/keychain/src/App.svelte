<script>
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { app, modalOpen, setLibraryOpen, start } from './keychain.svelte.js';
  import Library from './Library.svelte';
  import ItemList from './ItemList.svelte';
  import DetailPane from './DetailPane.svelte';
  import Dialogs from './Dialogs.svelte';

  onMount(start);
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     The three panes are Framework7
     pages side by side (decision 006); the sheet, the discard question and the delete alert are its modals. -->
<F7App theme="ios" darkMode="auto">
  <main id="workspace" class="kc-workspace" class:show-primary={app.libraryOpen} class:show-detail={app.showDetail}
    inert={modalOpen()} data-testid="workspace">
    <Library />
    <ItemList />
    <DetailPane />
    <div class="kc-scrim" aria-hidden="true" data-testid="library-scrim" onclick={() => setLibraryOpen(false)}></div>
  </main>
  <Dialogs />
</F7App>
