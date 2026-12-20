<script lang="ts">
  import CardHeader from './CardHeader.svelte';
  import Tile from './Tile.svelte';
  import ItemBar from './ItemBar.svelte';
  import {
    STATE_SYMBOL, STATE_TINT, STATE_TITLE, TILE, PLACE_SYMBOL, capitalised, imageTitle, isUp, megabytes, mountsOf, notShared,
    placeTitle, portText, ports, recipeSummary, restartText, runState, stackOf, words,
  } from './model.ts';
  import {
    app, askRemoveImage, askRemoveNetwork, askRemoveVolume, build, busyWith, can, cancelBuild, containerById, containerNamed,
    duplicateContainer, editContainer, newContainer, recipeById, restart, showLogs, toggle,
  } from './store.svelte.ts';
  import type { ContainerDetail, TileAction } from './types.ts';

  // The item in front (decision 008): a container's card, or an image's, a volume's, a network's or a recipe's. Each is
  // Assistants' card: the header with its actions, then grouped "label over value" rows, and its Remove at the foot.
  const selection = $derived(app.selection!);
  const back = $derived(placeTitle(app.place ?? 'all'));
  let showValues = $state(false);

  const detail = $derived(selection.kind === 'container' ? app.details[selection.id] : undefined);
  const row = $derived(selection.kind === 'container' ? containerById(selection.id) : undefined);
  const image = $derived(selection.kind === 'image' ? app.images.find(i => i.id === selection.id) : undefined);
  const volume = $derived(selection.kind === 'volume' ? app.volumes.find(v => v.name === selection.id) : undefined);
  const network = $derived(selection.kind === 'network' ? app.networks.find(n => n.name === selection.id) : undefined);
  const recipe = $derived(selection.kind === 'recipe' ? recipeById(Number(selection.id)) : undefined);

  /** The container's card: its list row (kept current, story 020) over its inspection. */
  const container: ContainerDetail | undefined = $derived(detail && detail !== 'gone' ? { ...detail, ...(row ?? {}) } : undefined);
  const title = $derived(container?.name ?? image?.name ?? volume?.name ?? network?.name ?? recipe?.name ?? '');

  // A group's fields as one list, so its rows (and their separators) are laid out together.
  type Field = [string, string, boolean?];
  const rows = (fields: (Field | false)[]): Field[] => fields.filter((f): f is Field => !!f);
  const settings = (c: ContainerDetail): Field[] => rows([
    ['image', c.image], !!words(c.command) && ['command', words(c.command), true], !!words(c.entrypoint) && ['entrypoint', words(c.entrypoint), true],
    ['restart', restartText(c.restart_policy, c.restart_retries)], !!c.health && ['health', c.health ?? ''], !!stackOf(c) && ['stack', stackOf(c) ?? ''],
  ]);

  function containerTiles(c: ContainerDetail): TileAction[] {
    const up = isUp(runState(c.state));
    const busy = !!busyWith(c);
    return [
      { title: up ? 'stop' : 'start', symbol: up ? 'square.fill' : 'play.fill', enabled: can('control') && !busy, onselect: () => toggle(c.id) },
      { title: 'restart', symbol: 'arrow.clockwise' /* the prototype's arrow.clockwise.circle.fill isn't bundled yet */, enabled: can('control') && up && !busy, onselect: () => restart(c.id) },
      { title: 'logs', symbol: 'doc.text.fill', enabled: can('logs'), onselect: () => showLogs(c.id) },
      { title: 'duplicate', symbol: 'plus.square.fill.on.square.fill', enabled: can('change'), onselect: () => duplicateContainer(c.id) },
    ];
  }
</script>

{#snippet field(label: string, value: string, mono = false)}
  <nc-row selectable="false" aria-label={`${label}, ${value}`}>
    <span class="field"><span class="label">{label}</span><span class="value" class:mono>{value}</span></span>
  </nc-row>
{/snippet}
{#snippet line(text: string, secondary = false, mono = false)}
  <nc-row selectable="false"><span class="line" class:secondary class:mono>{text}</span></nc-row>
{/snippet}
{#snippet user(name: string)}
  {@const c = containerNamed(name)}
  {#if c}
    {@const state = runState(c.state)}
    <nc-row selectable="false" aria-label={name}><span class="user"><Tile symbol={STATE_SYMBOL[state]} color={STATE_TINT[state]} size={24} weight="bold" label={STATE_TITLE[state]} /><span>{name}</span></span></nc-row>
  {:else}
    {@render line(name)}
  {/if}
{/snippet}

<nc-screen title="" back-button-title={title} data-screen="item" data-testid="item" class="card">
  <ItemBar />
  {#if selection.kind === 'container'}
    {#if detail === 'gone'}
      <!-- Gone while open (story 020): said, rather than stale settings. -->
      <nc-content-unavailable-view class="centered raised" image="exclamationmark.triangle" text="This Container Is Gone" secondary-text="It was removed outside Containers."></nc-content-unavailable-view>
    {:else if container}
      {@const c = container}
      {@const state = runState(c.state)}
      {@const busy = busyWith(c)}
      {#if can('change')}
        <nc-bar-item system-item="edit" aria-label="Edit" data-testid="edit" onclick={() => editContainer(c.id)}></nc-bar-item>
      {/if}
      <CardHeader symbol={STATE_SYMBOL[state]} color={STATE_TINT[state]} weight="bold" busy={!!busy} label={busy ? 'Changing' : STATE_TITLE[state]} title={c.name}
        subtitle={busy === 'stop' ? 'Stopping…' : busy === 'start' ? 'Starting…' : `${STATE_TITLE[state]} · ${c.status}`}
        tiles={containerTiles(c)} note={notShared(app.docker.operations, ['control', 'logs', 'change'])} />
      <nc-list>
        <nc-section>
          {#each settings(c) as [label, value, mono] (label)}{@render field(label, value, mono)}{/each}
        </nc-section>
        <nc-section header="Ports">
          {#each ports(c) as port (portText(port))}{@render line(portText(port), false, true)}{:else}{@render line('No ports', true)}{/each}
        </nc-section>
        <nc-section header="Mounts">
          {#each mountsOf(c) as mount (mount.target)}
            {@render field((mount.type === 'volume' ? 'volume' : 'folder') + (mount.read_only ? ', read-only' : ''), `${mount.source} → ${mount.target}`, true)}
          {:else}{@render line('No mounts', true)}{/each}
        </nc-section>
        <nc-section header="Networks">
          {#each c.networks ?? [] as name (name)}{@render line(name)}{/each}
        </nc-section>
        <!-- `header` too, so the section keeps a header's spacing; the slotted one, with Show Values, is what shows. -->
        <nc-section header="Environment">
          <div slot="header" class="header"><span>Environment</span>
            {#if c.env?.length}<button type="button" class="reveal" onclick={() => (showValues = !showValues)}>{showValues ? 'Hide Values' : 'Show Values'}</button>{/if}
          </div>
          {#each c.env ?? [] as entry (entry)}
            {@const cut = entry.indexOf('=')}
            <!-- Values stay dots until the person asks (story 004). -->
            {@render field(cut < 0 ? entry : entry.slice(0, cut), showValues ? entry.slice(cut + 1) : '••••••••', true)}
          {:else}{@render line('No variables', true)}{/each}
        </nc-section>
        {#if can('change')}
          <nc-section>
            <nc-row text="Remove Container" action destructive data-testid="remove" onselect={() => (app.alert = { kind: 'remove-container', id: c.id })}></nc-row>
          </nc-section>
        {/if}
      </nc-list>
    {/if}
  {:else if image}
    <CardHeader symbol={PLACE_SYMBOL.images} color={image.name ? TILE.images : TILE.dangling} title={imageTitle(image)} subtitle={`${megabytes(image.size)} · ${image.created}`} />
    <nc-list>
      <nc-section>
        {#each rows([!!image.digest && ['digest', image.digest ?? '', true], ['size', megabytes(image.size)], ['created', capitalised(image.created)]]) as [label, value, mono] (label)}{@render field(label, value, mono)}{/each}
      </nc-section>
      <nc-section header="Used By">
        {#each image.containers as name (name)}{@render user(name)}{:else}{@render line('No containers', true)}{/each}
      </nc-section>
      <nc-section>
        <nc-row text="New Container" action disabled={(!image.name || !can('change')) || undefined} onselect={() => newContainer(image.name ?? '')}></nc-row>
      </nc-section>
      <nc-section>
        <nc-row text="Remove Image" action destructive data-testid="remove" onselect={() => askRemoveImage(image)}></nc-row>
      </nc-section>
    </nc-list>
  {:else if volume}
    <CardHeader symbol={PLACE_SYMBOL.volumes} color={TILE.volumes} title={volume.name} subtitle={`${volume.driver} · created ${volume.created}`} />
    <nc-list>
      <nc-section>
        {#each rows([['data', volume.mountpoint ?? `/var/lib/docker/volumes/${volume.name}/_data`, true], ['driver', volume.driver],
          !!volume.anonymous && ['name', 'Made up by Docker']]) as [label, value, mono] (label)}{@render field(label, value, mono)}{/each}
      </nc-section>
      <nc-section header="Used By">
        {#each volume.containers as name (name)}{@render line(name)}{:else}{@render line('No containers', true)}{/each}
      </nc-section>
      <nc-section>
        <nc-row text="Remove Volume" action destructive data-testid="remove" onselect={() => askRemoveVolume(volume)}></nc-row>
      </nc-section>
    </nc-list>
  {:else if network}
    <CardHeader symbol={PLACE_SYMBOL.networks} color={TILE.networks} title={network.name} subtitle={[network.driver, network.subnet].filter(Boolean).join(' · ')} />
    <nc-list>
      <nc-section>
        {#each rows([['driver', network.driver], !!network.subnet && ['subnet', network.subnet ?? '', true], !!network.gateway && ['gateway', network.gateway ?? '', true],
          ['internal', network.internal ? 'Yes: no way out to other networks' : 'No'], ['attachable', network.attachable ? 'Yes' : 'No']]) as [label, value, mono] (label)}{@render field(label, value, mono)}{/each}
      </nc-section>
      <nc-section header="Containers">
        {#each network.containers as name (name)}{@render user(name)}{:else}{@render line('No containers', true)}{/each}
      </nc-section>
      <nc-section>
        {#if network.builtin}
          <!-- Docker's own: not offered, and said why (story 016). -->
          {@render line('Docker’s own network. It can’t be removed.', true)}
        {:else}
          <nc-row text="Remove Network" action destructive data-testid="remove" onselect={() => askRemoveNetwork(network)}></nc-row>
        {/if}
      </nc-section>
    </nc-list>
  {:else if recipe}
    <nc-bar-item system-item="edit" aria-label="Edit" data-testid="edit"
      onclick={() => (app.sheet = { kind: 'recipe', id: recipe.id, original: { name: recipe.name, dockerfile: recipe.dockerfile }, name: recipe.name, dockerfile: recipe.dockerfile })}></nc-bar-item>
    <CardHeader symbol={PLACE_SYMBOL.recipes} color={TILE.recipes} title={recipe.name} subtitle={recipeSummary(recipe)}
      note={notShared(app.docker.operations, ['build', 'change'])}
      tiles={[
        // One build per recipe at a time; while it runs, build becomes cancel (story 023).
        recipe.building && can('build') ? { title: 'cancel', symbol: 'xmark.circle.fill', onselect: () => cancelBuild(recipe.id) }
          : { title: 'build', symbol: 'hammer.fill', enabled: can('build'), onselect: () => build(recipe.id) },
        { title: 'output', symbol: 'doc.text.fill', enabled: !!recipe.output?.length, onselect: () => (app.page = { kind: 'output', id: String(recipe.id) }) },
        { title: 'new container', symbol: 'plus.circle.fill', enabled: !!recipe.last && can('change'), onselect: () => newContainer(recipe.name) },
      ]} />
    <!-- Its first group has a header: 20 pt under the tiles, as every card's first group. -->
    <nc-list class="headed">
      {#if recipe.last?.result === 'failed' && !recipe.building}
        <!-- Why the last build failed stays readable until the next build (story 014). -->
        <nc-section header="Last Build Failed"><nc-row selectable="false"><span class="failed">{recipe.last.error ?? ''}</span></nc-row></nc-section>
      {/if}
      <nc-section header="Dockerfile"><nc-row selectable="false"><pre class="dockerfile">{recipe.dockerfile}</pre></nc-row></nc-section>
      <nc-section>
        <nc-row text="Remove Recipe" action destructive data-testid="remove" onselect={() => (app.alert = { kind: 'remove-recipe', id: recipe.id })}></nc-row>
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* Assistants' card geometry: groups 16 pt from the window's edges, 20 pt apart. */
  .card { --nc-m-list-grouped-section-spacing: 20px; --nc-m-list-grouped-header-section-spacing: 20.5px; }
  /* The list sets its inset from its width, on itself: the card's 16 pt is the design's (decision 008). */
  .card nc-list { --nc-m-list-inset-grouped-inset: 16px !important; }
  /* As SwiftUI sets ContentUnavailableView on a page without search: about 12 pt above the middle (measured). */
  .raised { position: relative; top: -12px; }
  .headed { padding-top: 20px; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* A setting as Contacts shows a field: a small label in the primary colour over its value, 10 pt above and below. */
  .field { display: grid; gap: 2px; padding: 10px 0; min-width: 0; }
  .label { font: var(--nc-font-subheadline); color: var(--nc-color-label); }
  .value { font: var(--nc-font-body); color: var(--nc-color-label); overflow-wrap: anywhere; user-select: text; }
  .mono { font-family: "SF UI Mono", "UIKit Mono", ui-monospace, Menlo, monospace; }
  .line { font: var(--nc-font-body); color: var(--nc-color-label); overflow-wrap: anywhere; user-select: text; padding: 11px 0; }
  .line.mono { font-family: "SF UI Mono", "UIKit Mono", ui-monospace, Menlo, monospace; }
  .line.secondary { color: var(--nc-color-secondary-label); }
  .user { display: flex; align-items: center; gap: 12px; padding: 10px 0; font: var(--nc-font-body); color: var(--nc-color-label); min-width: 0; }
  .user span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .header { display: flex; justify-content: space-between; align-items: baseline; padding-top: 16px; padding-bottom: 6px; font: var(--nc-font-footnote); text-transform: uppercase;
    color: var(--nc-color-secondary-label); }
  .reveal { border: 0; padding: 0; background: none; font: var(--nc-font-subheadline); text-transform: none; color: var(--nc-tint); cursor: pointer; }
  .failed { padding: 11px 0; font: var(--nc-font-footnote); line-height: 18px; font-family: "SF UI Mono", "UIKit Mono", ui-monospace, Menlo, monospace; color: var(--nc-color-system-red); overflow-wrap: anywhere; user-select: text; }
  .dockerfile { margin: 0; padding: 15px 0; white-space: pre-wrap; overflow-wrap: anywhere; font: var(--nc-font-footnote); line-height: 18px; font-family: "SF UI Mono", "UIKit Mono", ui-monospace, Menlo, monospace;
    color: var(--nc-color-label); user-select: text; }
</style>
