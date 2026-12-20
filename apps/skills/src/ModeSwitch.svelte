<script>
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import Button from 'framework7-svelte/components/button.svelte';

  /** Two reading or writing modes (Preview and Source, Write and Preview) as Framework7's strong Segmented, with the
   *  buttons as tabs. The card draws it 32 pt tall; the area around it takes presses 6 above and below, so each segment
   *  is a 44 pt target (Framework7's Segmented clips what its buttons draw). The arrow keys move between the tabs. */
  let { label, modes, current, onChoose } = $props();

  let area;
  function press(event) {
    // A press in the margin around the control chooses the segment above or below it.
    if (event.target !== area) return;
    const control = area.firstElementChild.getBoundingClientRect();
    const index = Math.min(modes.length - 1, Math.max(0, Math.floor((event.clientX - control.left) / control.width * modes.length)));
    onChoose(modes[index]);
  }
  function key(event) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = modes[(modes.indexOf(current) + step + modes.length) % modes.length];
    onChoose(next);
    area.querySelector(`[data-mode="${next}"]`)?.focus();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="skills-mode-area" bind:this={area} onclick={press}>
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <Segmented strong class="skills-mode" role="tablist" aria-label={label} onkeydown={key}>
    {#each modes as mode (mode)}
      <Button type="button" role="tab" active={current === mode} aria-selected={current === mode ? 'true' : 'false'}
        tabindex={current === mode ? 0 : -1} data-mode={mode} onClick={() => onChoose(mode)}>{mode}</Button>
    {/each}
  </Segmented>
</div>
