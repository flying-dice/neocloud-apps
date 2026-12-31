<script lang="ts">
  import { answers, keyOf, others } from './model.ts';
  import { app, askDelete, choose, newName, recordByKey, records } from './store.svelte.ts';

  // A name's detail, as a contact's card in iOS 18 Contacts: what the server answers for it, its other addresses (each
  // opens), how to change the address, and Delete in red at the foot, asked first. `wide`: the iPad's rightmost panel,
  // with the expand button at its leading edge and New Name top right (rules 19 and 20).
  let { key, wide = false }: { key: string; wide?: boolean } = $props();

  const record = $derived(recordByKey(key));
  const rest = $derived(record ? others(records(), record) : []);
  const gone = $derived(app.removed[key]);
  /** Where no server can run, nothing answers for the name (story 016). */
  const kept = $derived(app.board?.server.supported === false ? 'This name is kept but not served: this host can’t run the server. ' : '');
</script>

<nc-screen title={record?.name ?? ''} data-screen="name" data-testid="name">
  {#if wide}
    <nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
      aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
    <nc-bar-item system-item="add" aria-label="New Name" data-testid="new-name" onclick={newName}></nc-bar-item>
  {/if}
  {#if record}
    <nc-list>
      <nc-section header="Answers" footer={kept + 'To change the address, delete this name and add it again.'}>
        {#each answers(record) as name (name)}
          <nc-row text={name} value={record.address}></nc-row>
        {/each}
      </nc-section>
      {#if rest.length}
        <nc-section header="Other Addresses">
          {#each rest as other (keyOf(other))}
            <nc-row text={other.address} accessory="chevron" onselect={() => choose(keyOf(other))}></nc-row>
          {/each}
        </nc-section>
      {/if}
      <nc-section>
        <nc-row text={rest.length ? 'Delete This Address' : 'Delete Name'} action destructive data-testid="delete"
          onselect={() => askDelete(record)}></nc-row>
      </nc-section>
    </nc-list>
  {:else}
    <!-- Removed by an agent or another window while open (story 015): said where the person is looking, no passing
         message (rule 18). Back (iPhone) or another name (iPad) leaves it. -->
    <nc-content-unavailable-view class="fill" image="globe" text="Name Removed"
      secondary-text={gone ? `“${gone.name}” at ${gone.address} was removed by an agent or another window. Machines can no longer reach it by this name.`
        : 'This name was removed by an agent or another window.'}></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* The screen's whole height under the bar, so the view sits in its middle, as SwiftUI centres ContentUnavailableView. */
  .fill { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 24px); }
</style>
