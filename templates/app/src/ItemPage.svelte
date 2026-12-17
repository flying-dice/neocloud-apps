<script>
  import ItemHeading from './components/atoms/ItemHeading.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import ItemContent from './components/organisms/ItemContent.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import { onDestroy, untrack } from 'svelte';
  import EmptyState from './EmptyState.svelte';
  import LoadProblem from './LoadProblem.svelte';
  import { find, items } from './items.svelte.js';
  import { split } from './viewport.svelte.js';

  let { f7route } = $props();
  // Framework7 gives each item its own page, so the id is fixed for the page's life.
  const id = untrack(() => f7route.params.id);
  const item = $derived(find(id));
  let heading = $state();

  items.open = id;
  // Framework7 mounts the next item's page before it removes this one.
  onDestroy(() => { if (items.open === id) items.open = null; });

  // On a phone the page slides in from a chosen row: once it is in, focus its title so the reader starts at the top.
  // Beside the list, focus stays on the row.
  function focusTitle() {
    if (!split.current && document.activeElement?.closest('.page-master, .page-previous')) heading?.focus();
  }
</script>

<Page onPageAfterIn={focusTitle} data-testid="item-page" data-item={id}>
  <!-- Back appears on a phone only: beside the list it has nowhere to go. -->
  <Navbar {title} left={split.current ? undefined : back} />
  {#if item}
    <ItemContent {item} />
  {:else if items.problem}
    <LoadProblem focusTarget={() => heading} data-testid="item-problem" />
  {:else if items.list === null}
    <Block class="starter-loading" role="status"><Preloader /><span>Loading item</span></Block>
  {:else}
    <EmptyState glyph="question_circle" title="Item Not Found" message="This item isn’t in the list any more." data-testid="item-missing" />
  {/if}
</Page>

{#snippet back()}
  <Link back iconOnly aria-label="Items" title="Items" data-testid="back"><Icon icon="icon-back" aria-hidden="true" /></Link>
{/snippet}

{#snippet title()}
  <ItemHeading title={item?.title ?? 'Item'} bind:element={heading} testId="item-title" />
{/snippet}
