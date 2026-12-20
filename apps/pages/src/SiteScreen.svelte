<script lang="ts">
  import Footer from './Footer.svelte';
  import ItemBar from './ItemBar.svelte';
  import Spinner from './Spinner.svelte';
  import { configure, lines } from './content.ts';
  import { addresses, footerOf, tileOf } from './model.ts';
  import { app, askToRemove, inFlight, openEdit, setEnabled } from './store.svelte.ts';
  import type { Site } from './types.ts';

  // One site, as iOS 18 Settings' page for a Wi-Fi network: its switch first, what it is reached at, its folder, and the
  // red action last in its own group.
  let { site }: { site: Site } = $props();

  const server = $derived(app.server!);
  const changing = $derived(app.changing === site.id);
  const busy = $derived(inFlight());
  const tile = $derived(tileOf(site, server));
  const footer = $derived(footerOf(site, server, app.changing));
  const reached = $derived(addresses(site, server));

  /** The switch is the shell's, inside the row, named by the site (story 006). Its state is the row's `on` property, set
   *  here: Svelte reads an attribute named `on` as an event handler (README). The spec finds it by its test id. */
  const named = (row: HTMLElement & { updateComplete?: Promise<unknown>; on?: boolean }) => {
    row.on = site.enabled;
    void row.updateComplete?.then(() => row.querySelector('nc-switch')?.setAttribute('data-testid', 'site-switch'));
  };
  /** Each address opens in the browser, over http, in one tap (story 003). */
  const open = (address: string) => window.open(`http://${address}/`, '_blank', 'noopener');
  let remove: HTMLElement | undefined = $state();
</script>

<nc-screen title={site.name} data-screen="site" data-testid="site">
  <ItemBar />
  <nc-bar-item system-item="edit" data-testid="edit" disabled={busy || undefined} onclick={() => openEdit(site.id)}></nc-bar-item>
  <nc-list>
    <nc-section>
      <nc-row text={site.name} accessory="switch" disabled={busy || undefined} {@attach named}
        {@attach configure(() => lines({ title: site.name, tile, busy: changing, disabled: busy }))}
        onchange={(event: CustomEvent<{ on: boolean }>) => setEnabled(site.id, event.detail.on)}>{#if changing}<Spinner />{/if}</nc-row>
      <Footer text={footer.text} warning={footer.warning} />
    </nc-section>
    {#if reached.length}
      <nc-section header="Addresses">
        {#each reached as address (address)}
          <nc-row text={address} action onselect={() => open(address)}></nc-row>
        {/each}
      </nc-section>
    {/if}
    <nc-section header="Folder">
      <nc-row text={site.folder} selectable="false" class="selectable"></nc-row>
    </nc-section>
    <nc-section>
      <!-- Greyed while a change is in flight, as the prototype's disabled destructive button: the row draws `destructive`
           red even when disabled, so it is red only while it can be used. -->
      <nc-row bind:this={remove} text="Remove Site" destructive={!busy || undefined} disabled={busy || undefined} data-testid="remove-site"
        onselect={() => askToRemove(site.id, remove ?? null)}></nc-row>
      <Footer text="The site is no longer served. Its folder is not touched." />
    </nc-section>
  </nc-list>
</nc-screen>

