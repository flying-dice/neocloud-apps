<script>
  /**
   * The A–Z index down the trailing edge of a lettered list, as Contacts: tap or drag along it to jump to a letter's
   * section. Wrap the list in it; `letters` defaults to A–Z and #. `onjump(letter)` overrides the default jump, which
   * scrolls the GroupedList section headed by that letter (or the nearest one after it) into view.
   */
  let { letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'], onjump, hidden = false, children, ...rest } = $props();

  let host;

  function jump(letter) {
    if (onjump) return onjump(letter);
    const headers = [...host.querySelectorAll('ui-list-section[data-header]')];
    const at = headers.find(section => section.dataset.header >= letter) ?? headers.at(-1);
    at?.scrollIntoView({ block: 'start' });
  }

  function track(event) {
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientY - box.top) / box.height) * letters.length);
    if (letters[index]) jump(letters[index]);
  }
</script>

<div class="indexed" bind:this={host} {...rest}>
  {@render children?.()}
  {#if !hidden}
    <!-- The letters are a pointer shortcut; the list's own headings are what assistive technology reads. -->
    <div class="index" aria-hidden="true" onpointerdown={track} onpointermove={track}>
      {#each letters as letter (letter)}<span>{letter}</span>{/each}
    </div>
  {/if}
</div>

<style>
  /* Contacts' index: 11 pt semibold letters in the tint, centred down the trailing edge and staying in view. */
  .indexed { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 0; }
  /* Centred between the list's top (below the search field, 54 pt below the middle on an iPhone 16 Pro) and the home
     indicator: 50% + 54 pt less half its 413 pt (27 letters of 15 pt and 4 pt above and below). */
  .index { position: sticky; top: calc(50% - 152.5px); align-self: start; justify-self: end; display: grid; width: 18px; padding: 4px 0;
    touch-action: none; user-select: none; cursor: default; }
  .index span { display: block; height: 15px; font: 600 11px/15px var(--ui-font-family, system-ui); text-align: center; color: var(--ui-tint); }
</style>
