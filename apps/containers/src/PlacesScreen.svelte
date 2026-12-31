<script lang="ts">
  import { NCImageSymbolConfiguration, NCListContentConfiguration } from '@neocloud/kit';
  import { ALL_CAPABILITIES, notShared, placeSymbol, placeTitle } from './model.ts';
  import { app, countIn, openPlace, shares, stacks } from './store.svelte.ts';
  import type { PlaceId } from './types.ts';

  // The places, as Files' Browse (decision 002): All Containers, then each Compose stack, then Docker's images, volumes
  // and networks and the app's recipes, each with its count, or "Not Shared" where this node's Docker doesn't share it
  // (story 025). ⋯ holds Connect to Docker, as Browse's holds Connect to Server; the foot names the Docker in use.
  const RESOURCES: PlaceId[] = ['images', 'volumes', 'networks', 'recipes'];
  const value = (place: PlaceId) => (shares(place) ? String(countIn(place)) : 'Not Shared');
  const testid = (place: PlaceId) => (place.startsWith('stack:') ? 'stack-' + place.slice(6) : 'place-' + place);
  /** A place's row as the prototype draws it: the symbol body-sized (17 pt, regular) in the tint, as Files' Browse, not
   *  the list's default large-scale symbol; its name, and the count trailing in grey. */
  const SYMBOL_SIZE = NCImageSymbolConfiguration.withPointSize(17, 'regular', 'medium');
  const content = (place: PlaceId, count: string) => (row: HTMLElement & { contentConfiguration?: NCListContentConfiguration | null }) => {
    const configuration = NCListContentConfiguration.valueCell();
    configuration.text = placeTitle(place);
    configuration.secondaryText = count;
    configuration.image = placeSymbol(place);
    configuration.imageProperties.tintColor = 'tintColor';
    configuration.imageProperties.preferredSymbolConfiguration = SYMBOL_SIZE;
    row.contentConfiguration = configuration;
  };
  const footer = $derived(app.unsupported ?? [
    `Docker ${app.docker.version} on ${app.docker.address || 'this node'}`,
    ...[notShared(app.docker.operations, ALL_CAPABILITIES)].filter(Boolean).map(line => line + ' Its operator decides what it shares.'),
  ].join('\n\n'));
</script>

{#snippet row(place: PlaceId)}
  <nc-row {@attach content(place, value(place))} accessory="chevron"
    aria-label={`${placeTitle(place)}, ${value(place)}`} current={(!app.compact && app.place === place) || undefined}
    data-testid={testid(place)} onselect={() => openPlace(place)}></nc-row>
{/snippet}

<nc-screen title="Docker" data-screen="places" data-testid="places-screen">
  <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="places-more">
    <nc-action title="Connect to Docker…" symbol="server.rack" onselect={() => (app.sheet = { kind: 'connect', address: app.docker.address ?? '' })}></nc-action>
  </nc-bar-item>
  {#if app.loaded && !app.failed}
    <nc-list>
      <nc-section>{@render row('all')}</nc-section>
      {#if stacks().length}
        <nc-section header="Stacks">
          {#each stacks() as stack (stack)}{@render row(`stack:${stack}`)}{/each}
        </nc-section>
      {/if}
      <nc-section header="Resources">
        {#each RESOURCES as place (place)}{@render row(place)}{/each}
        <div slot="footer" class="footer">{footer}</div>
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* A group's footer as iOS sets one: footnote, secondary, with its paragraphs kept. */
  .footer { padding: 7px 20px 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); white-space: pre-line; }
</style>
