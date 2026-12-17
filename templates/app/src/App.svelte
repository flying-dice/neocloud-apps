<script>
  import F7App from 'framework7-svelte/components/app.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import EmptyState from './EmptyState.svelte';
  import { items, load } from './items.svelte.js';
  import { routes } from './routes.js';
  import { SPLIT, split } from './viewport.svelte.js';

  load();

  // Framework7 moves each routed page to the end of its View, out of the range of nodes Svelte 5 removes with the page's
  // component. When the router drops a page (Back, or another item beside the list), Svelte destroys the component in its
  // next update and the page's element would stay behind, hidden as the next page: remove it once Svelte is done.
  f7ready(f7 => f7.on('pageBeforeRemove', page => {
    setTimeout(() => page.el?.remove());
  }));
  // Beside the list on a wide window, before an item is chosen. A detail page covers it.
  const placeholder = $derived(split.current && !items.open && Boolean(items.list?.length));
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints. -->
<F7App theme="ios" darkMode="auto" {routes}>
  <div class="starter-placeholder" hidden={!placeholder} data-testid="detail-placeholder">
    <EmptyState glyph="doc_text" title="No Item Selected" message="Choose an item to see its details." />
  </div>
  <!-- The list is the master page: from SPLIT pixels wide the chosen item opens beside it; on a phone it slides over it,
       with the back link, the edge swipe and the browser's Back. The address keeps the open item after the mount
       (#!/items/<id>/). -->
  <View main url="/" browserHistory browserHistoryRoot={location.pathname} browserHistorySeparator="#!"
    masterDetailBreakpoint={SPLIT} />
</F7App>
