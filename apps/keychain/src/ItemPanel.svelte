<script lang="ts">
  import ItemScreen from './ItemScreen.svelte';
  import ServiceTile from './ServiceTile.svelte';
  import { app, newItem, ready, selected } from './store.svelte.ts';

  // The item's panel on iPad (STYLE-GUIDE rules 19, 20): the open item, or No Item Open, with Add Item top right
  // whether an item is open or not, and the expand button at the leading edge giving the item the window. In iPad
  // portrait with the places shown the panel is too narrow for the page's rows (73 to 115 pt, measured): below 240 pt it
  // says what is open in brief instead (decision 009).
  let { narrow }: { narrow: boolean } = $props();
  const item = $derived(selected());
</script>

<nc-screen title="" data-screen="item" data-testid="item">
  {#if ready()}
    <nc-bar-item system-item="add" aria-label="Add Item" data-testid="add-item" onclick={newItem}></nc-bar-item>
  {/if}
  {#if item}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
  {/if}
  {#if item && narrow}
    <!-- The item in brief: its tile, service and account, each on one line with an ellipsis. -->
    <div class="brief" role="group" aria-label={`${item.service}, ${item.account}`}>
      <ServiceTile service={item.service} size={44} />
      <span class="name">{item.service}</span>
      <span class="account">{item.account}</span>
    </div>
  {:else if item}
    {#key item.id}<ItemScreen {item} />{/key}
  {:else if narrow}
    <div class="none"><nc-image-view image="key" point-size="34" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view><span>No Item Open</span></div>
  {:else}
    <nc-content-unavailable-view class="centered" image="key" text="No Item Open"
      secondary-text={ready() && app.items.length ? 'Choose an item from the list.' : undefined}></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  .brief { display: grid; justify-items: center; gap: 6px; padding: 24px 8px 0; min-width: 0; }
  .brief > span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name { font: var(--nc-font-headline); letter-spacing: var(--nc-tracking-headline); color: var(--nc-color-label); }
  .account { font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label); }
  .none { display: grid; justify-items: center; align-content: center; gap: 8px; padding: 0 8px; text-align: center;
    min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px));
    font: var(--nc-font-headline); letter-spacing: var(--nc-tracking-headline); color: var(--nc-color-label); }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
