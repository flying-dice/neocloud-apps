<script lang="ts">
  import { PLACES, dockerLabel, inPlace } from './model.ts';
  import { app, openPlace } from './store.svelte.ts';

  // The first column, as Assistants' Lists and Chats' Filters: the sites by state, each with its symbol and how many it
  // holds, then the server's own pages, and which Docker the server runs on (story 001).
  const filters = PLACES.filter(place => ['all', 'on', 'off', 'missing'].includes(place.id));
  const pages = PLACES.filter(place => ['log', 'settings'].includes(place.id));
  const count = (id: (typeof PLACES)[number]['id']) => (app.load === 'ready' ? String(app.sites.filter(site => inPlace(site, id)).length) : undefined);
  const runsOn = $derived(app.server?.docker ? dockerLabel(app.server).replace('Docker at ', 'the Docker at ') : 'this machine’s Docker');
  const current = (id: string) => (!app.compact && (app.place ?? 'all') === id) || undefined;
</script>

<nc-screen title="Pages" data-screen="places" data-testid="places-screen">
  <nc-list>
    <nc-section>
      {#each filters as place (place.id)}
        <nc-row text={place.title} symbol={place.symbol} value={count(place.id)} accessory="chevron" current={current(place.id)}
          data-testid={'place-' + place.id} onselect={() => openPlace(place.id)}></nc-row>
      {/each}
    </nc-section>
    <nc-section header="Server" footer={app.load === 'unavailable' ? app.unavailable : `The server runs on ${runsOn}.`}>
      {#each pages as place (place.id)}
        <nc-row text={place.title} symbol={place.symbol} accessory="chevron" current={current(place.id)}
          data-testid={'place-' + place.id} onselect={() => openPlace(place.id)}></nc-row>
      {/each}
    </nc-section>
  </nc-list>
</nc-screen>
