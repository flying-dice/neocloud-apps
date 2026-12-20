<script lang="ts">
  import { ADD_TITLE } from './model.ts';
  import { app, canAdd, newContainer } from './store.svelte.ts';

  // iPad (rules 19 and 20): the item's bar leads with the expand button, which gives the item the whole window, and ends
  // with the place's +, open item or not. A stack has no + (decision 002). On a phone neither shows: the + is in the list's bar.
  const place = $derived(app.place ?? 'all');
  function add() {
    if (place === 'all') newContainer();
    else if (place === 'images') app.sheet = { kind: 'pull', reference: '' };
    else if (place === 'volumes') app.sheet = { kind: 'volume', name: '', driver: 'local', labels: [] };
    else if (place === 'networks') app.sheet = { kind: 'network', name: '', driver: 'bridge', subnet: '', gateway: '', internal: false, attachable: false, labels: [] };
    else if (place === 'recipes') app.sheet = { kind: 'recipe', original: { name: '', dockerfile: '' }, name: '', dockerfile: '' };
  }
</script>

{#if !app.compact}
  <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
    aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
  {#if canAdd(place)}
    <nc-bar-item system-item="add" aria-label={ADD_TITLE[place]} data-testid="add" onclick={add}></nc-bar-item>
  {/if}
{/if}
