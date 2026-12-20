<script>
  /**
   * Messages' To: line: a label, the chosen people as tinted chips, a field to type more, and ⊕ to choose from all of
   * them. A chip tapped is taken out. Below it the app lists what the typing matches.
   *
   * `label` ("To:", "Add:"), `chips`: [{ id, title }], `value`, `oninput(text)`, `onremove(chip)`, `onadd()` (⊕),
   * `limit`: how many chips it takes (the field hides once full), `autofocus`.
   */
  let { label = 'To:', chips = [], value = '', oninput = undefined, onremove = undefined, onadd = undefined, limit = Infinity, autofocus = false, testids = {}, ...rest } = $props();

  // Focused by its screen as the screen comes on top (the shell's [autofocus]), once a sheet has finished presenting.
  // Set here, not as Svelte's autofocus, which would focus it at once, mid-slide.
  const focusFirst = (input) => { input.toggleAttribute('autofocus', !!autofocus); };
  const full = $derived(chips.length >= limit);
</script>

<div class="recipients" {...rest}>
  <span class="label">{label}</span>
  {#each chips as chip (chip.id)}
    <button type="button" class="chip" aria-label={`${chip.title}, remove`} onclick={() => onremove?.(chip)} data-testid={testids.chip}>{chip.title}</button>
  {/each}
  {#if !full}
    <input {@attach focusFirst} {value} aria-label={label.replace(':', '')} autocomplete="off" autocapitalize="off" spellcheck="false"
      oninput={event => oninput?.(event.currentTarget.value)} data-testid={testids.field} />
    {#if onadd}
      <nc-button class="add" image="plus.circle" aria-label="Choose from all" onprimaryActionTriggered={() => onadd?.()} data-testid={testids.add}></nc-button>
    {/if}
  {/if}
</div>

<style>
  /* Messages' line: 17 pt, the label in secondary grey, chips in the tint on a light tint fill, a hairline beneath. */
  .recipients { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 44px; padding: 4px 16px; box-sizing: border-box;
    border-bottom: 0.5px solid var(--nc-color-separator, rgb(60 60 67 / 0.29)); font: var(--nc-font-body); }
  .label { color: var(--nc-color-secondary-label); }
  .chip { padding: 3px 8px; border: 0; border-radius: 6px; font: inherit; color: var(--nc-tint); cursor: pointer;
    background: color-mix(in srgb, var(--nc-tint) 12%, transparent); }
  .chip:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 1px; }
  input { flex: 1; min-width: 6em; border: 0; outline: none; background: none; font: inherit; color: var(--nc-color-label); caret-color: var(--nc-tint); }
  .add { flex: none; width: 28px; height: 28px; }
</style>
