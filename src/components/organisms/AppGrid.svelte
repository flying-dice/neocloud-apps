<script>
  import AppTile from '../molecules/AppTile.svelte';

  let { shown, query, keepSearch, launch } = $props();
  /** The icon the arrow keys last moved to. */
  let roving = $state(0);
  /** The one icon in the Tab order: the roving one, or the last when a registry refresh leaves fewer icons. */
  const tabStop = $derived(Math.min(roving, Math.max(0, shown.length - 1)));

  $effect(() => {
    query;
    roving = 0;
  });

  // The arrow keys move between icons, as many to a row as the layout shows.
  function arrow(event) {
    const buttons = [...event.currentTarget.querySelectorAll('.home-app')];
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const nextRow = buttons.findIndex((button) => button.offsetTop !== buttons[0].offsetTop);
    const columns = nextRow < 0 ? buttons.length : nextRow;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
    if (!step) return;
    event.preventDefault();
    roving = Math.min(buttons.length - 1, Math.max(0, at + step));
    buttons[roving].focus();
  }
</script>

<!-- The arrow keys rove between the icons. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="home-grid" role="list" aria-label="Apps" data-testid="home" onkeydown={arrow}>
  {#each shown as app, i (app.id)}
    <div class="tile" role="listitem"><AppTile {app} tabStop={i === tabStop} {keepSearch} {launch} /></div>
  {/each}
</div>

<style>
  .home-grid { display: flex; flex-wrap: wrap; gap: 26px 22px; justify-content: center; flex: none; width: 100%; }
  .home-grid:not(:empty) { margin-block-start: auto; }
  .tile { display: contents; }
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .home-grid:not(:empty) { margin-block-start: 0; gap: 18px clamp(6px, 50vw - 168px, 22px); }
  }
</style>
