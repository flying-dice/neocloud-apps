<script lang="ts">
  import { PLACES } from './model.ts';
  import { app, openPlace } from './store.svelte.ts';

  // The places, as Chats' Filters: white rows in rounded groups on the grey ground (rule 10), each with its symbol and,
  // in grey, how many programs there are, or which machine this is (rule 11).
  const current = (place: 'processes' | 'machine') => (!app.compact && (app.place ?? 'processes') === place) || undefined;
</script>

<nc-screen title="Processes" data-screen="places" data-testid="places-screen">
  <nc-list>
    <nc-section>
      <nc-row text={PLACES.processes.title} symbol={PLACES.processes.symbol} value={app.phase === 'ready' ? String(app.processes.length) : ''}
        current={current('processes')} data-testid="place-processes" onselect={() => openPlace('processes')}></nc-row>
    </nc-section>
    <nc-section>
      <nc-row text={PLACES.machine.title} symbol={PLACES.machine.symbol} value={app.machine?.hostname ?? ''}
        current={current('machine')} data-testid="place-machine" onselect={() => openPlace('machine')}></nc-row>
    </nc-section>
  </nc-list>
</nc-screen>
