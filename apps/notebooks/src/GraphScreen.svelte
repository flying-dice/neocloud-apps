<script lang="ts">
  import { layout } from './rules.ts';
  import { app, edges, locked, newNote, open } from './store.svelte.ts';

  // The graph (stories/014), a place of its own in the notes' column (decisions/005): each note a point, each linked
  // pair one line, on a white rounded card on the grey ground, with how many notes and links there are. It fits the
  // column, never scrolling sideways, and is laid out the same every time (rules.layout). Choosing a point opens its
  // note; the open note is ringed.
  const INSET = 52;
  const pairs = $derived(edges());
  const places = $derived(layout(app.notes, pairs));
  let width = $state(0);
  let height = $state(0);
  const point = (id: number) => {
    const p = places.get(id) ?? { x: 0.5, y: 0.5 };
    return { x: INSET + p.x * (width - INSET * 2), y: INSET + p.y * (height - INSET * 2) };
  };
  const held = $derived(locked());
</script>

<nc-screen title="Graph" data-screen="notes" data-testid="graph">
  {#if app.compact}
    <nc-bar-item system-item="compose" aria-label="New Note" data-testid="graph-compose" disabled={held || undefined} onclick={() => newNote()}></nc-bar-item>
  {/if}
  {#if !app.notes.length}
    <nc-content-unavailable-view class="centered" image="map" text="No Notes"
      secondary-text="Each note will be a point here, and each link between two notes a line."></nc-content-unavailable-view>
  {:else}
    <div class="graph">
      <p class="count">{app.notes.length} {app.notes.length === 1 ? 'note' : 'notes'} · {pairs.length} {pairs.length === 1 ? 'link' : 'links'}</p>
      <div class="card" bind:clientWidth={width} bind:clientHeight={height}>
        {#if width && height}
          <svg aria-hidden="true" {width} {height}>
            {#each pairs as [a, b] (a + ',' + b)}
              {@const p = point(a)}{@const q = point(b)}
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
            {/each}
          </svg>
          {#each app.notes as note (note.id)}
            {@const p = point(note.id)}
            {@const current = note.id === app.selected}
            <button type="button" class="point" class:current style:left={p.x - 48 + 'px'} style:top={p.y - 11 + 'px'} aria-label={note.title}
              aria-current={current ? 'true' : undefined} disabled={held || undefined} data-testid={'graph-' + note.id} onclick={() => open(note.id)}>
              <svg class="dot" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="6" />{#if current}<circle class="ring" cx="11" cy="11" r="10" />{/if}</svg><span class="title">{note.title}</span>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</nc-screen>

<style>
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
  /* The column below the bar, less the home indicator's inset: the count, then the card to 16 pt from the bottom. */
  .graph { display: flex; flex-direction: column; box-sizing: border-box;
    height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); padding: 0 16px 16px; }
  .count { margin: 12px 0 8px; text-align: center; font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-secondary-label); }
  .card { position: relative; flex: 1; min-height: 0; overflow: hidden; border-radius: 10px; background: var(--nc-color-secondary-system-grouped-background); }
  .card > svg { position: absolute; inset: 0; }
  /* systemGray: 3.3:1 on the light card, 5:1 on the dark (graphics need 3:1). */
  line { stroke: var(--nc-color-system-gray); stroke-width: 1; }
  .point { position: absolute; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 96px; padding: 0; border: 0;
    background: none; color: var(--nc-color-label); cursor: pointer; font: inherit; }
  .dot { position: static; flex: none; fill: var(--nc-color-system-gray); }
  .current .dot { fill: var(--nc-tint); }
  .ring { fill: none; stroke: var(--nc-tint); stroke-width: 2; }
  .title { max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--nc-font-caption2); letter-spacing: var(--nc-tracking-caption2); }
  .current .title { color: var(--nc-tint); }
  .point:disabled { cursor: default; opacity: 0.45; }
  .point:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; border-radius: 6px; }
</style>
