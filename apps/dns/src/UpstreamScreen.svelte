<script lang="ts">
  import { NCCellAccessory } from '@neocloud/kit';
  import { MAX_UPSTREAMS, upstreamList, upstreamProblem, upstreams } from './model.ts';
  import { app, saveUpstreams } from './store.svelte.ts';
  import { field } from './field.ts';
  import Footer from './Footer.svelte';

  // The upstream servers as a list of addresses, as iOS 18 lists DNS servers (Wi-Fi › Configure DNS › Manual): each
  // removable with its red −, and Add Server with its green + below them. Save, top right, once they are valid and
  // different (decision 003).
  let next = 0;
  let entries = $state((app.board ? upstreamList(app.board) : []).map(text => ({ id: next++, text })));
  const texts = $derived(entries.map(entry => entry.text));
  const problem = $derived(upstreamProblem(texts));
  const kept = $derived(upstreams(texts));
  const saved = $derived(app.board ? upstreamList(app.board) : []);
  const canSave = $derived(!problem && kept.join(',') !== saved.join(','));

  const removable = (cell: HTMLElement & { accessories?: unknown }) => { cell.accessories = [NCCellAccessory.delete({ accessibilityLabel: 'Remove' })]; };
  const insertable = (cell: HTMLElement & { accessories?: unknown }) => { cell.accessories = [NCCellAccessory.insert()]; };
  const remove = (id: number) => { entries = entries.filter(entry => entry.id !== id); };
</script>

<nc-screen title="Upstream Servers" data-screen="upstream" data-testid="upstream">
  <nc-bar-item title="Save" prominent disabled={!canSave || undefined} data-testid="save" onclick={() => saveUpstreams(kept)}></nc-bar-item>
  <nc-list>
    <nc-section header="Servers">
      {#each entries as entry, index (entry.id)}
        <nc-row editing {@attach removable} onselect={() => remove(entry.id)}>
          <nc-text-field class="fill" placeholder="Address" keyboard-type="numbersAndPunctuation" autocapitalization-type="none"
            autocorrection-type="no" data-testid={'upstream-' + index}
            {@attach field({ value: entry.text, oninput: value => (entry.text = value) })}></nc-text-field>
        </nc-row>
      {/each}
      {#if kept.length < MAX_UPSTREAMS}
        <nc-row text="Add Server" editing action data-testid="add-server" {@attach insertable}
          onselect={() => (entries = [...entries, { id: next++, text: '' }])}></nc-row>
      {/if}
      <div slot="footer"><Footer {problem} note={kept.length ? 'Names the server doesn’t hold are asked of these, in order.'
        : 'With no upstream servers, the server answers only for your own names.'} /></div>
    </nc-section>
  </nc-list>
</nc-screen>

<style>
  .fill { flex: 1; width: 100%; min-width: 0; }
</style>
