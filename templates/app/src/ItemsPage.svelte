<script>
  import ItemHeading from './components/atoms/ItemHeading.svelte';
  import ItemRows from './components/molecules/ItemRows.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import EmptyState from './EmptyState.svelte';
  import LoadProblem from './LoadProblem.svelte';
  import { items } from './items.svelte.js';
  import { split } from './viewport.svelte.js';

  let heading = $state();

  // The row a phone's detail page was opened from: Back returns focus to it.
  let returnTo = null;

  // Back on a phone: once the list has slid back in, focus the row the item was opened from.
  function restoreFocus() {
    if (split.current || returnTo === null) return;
    const id = returnTo;
    returnTo = null;
    // Leave focus alone if the reader has already moved on to a control outside the pages.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest('.page')) return;
    document.querySelector(`.page-master a[data-item="${CSS.escape(id)}"]`)?.focus();
  }
</script>

{#snippet title()}<ItemHeading title="Items" bind:element={heading} testId="items-title" />{/snippet}

<Page class="nc-collection" withNavbarLarge onPageAfterIn={restoreFocus} data-testid="items-page">
  <Navbar large title="Items" titleLarge={title} />
  {#if items.problem}
    <LoadProblem focusTarget={() => heading} data-testid="items-problem" />
  {:else if items.list === null}
    <Block class="starter-loading" role="status" data-testid="items-loading">
      <Preloader /><span>Loading items</span>
    </Block>
  {:else if items.list.length === 0}
    <EmptyState glyph="list_bullet" title="No Items" message="Items appear here when the app’s API returns them." data-testid="items-empty" />
  {:else}
    <ItemRows records={items.list} twoPane={split.current} open={items.open} onSelect={id => { returnTo = id; }} />
  {/if}
</Page>
