<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';

  let { key, entryClear = false, pending = false, glyph, onpress } = $props();
  const label = $derived(key.action === 'clear' ? (entryClear ? 'C' : 'AC') : key.label);
  const name = $derived(key.action === 'clear' ? (entryClear ? 'Clear entry' : 'All clear') : key.name);
  // AC and the Backspace symbol need less space than a single digit.
  const size = $derived(Math.round(glyph * (key.action === 'clear' ? 0.62 : key.action === 'backspace' ? 0.77 : 1)));
</script>

<!-- Explicit tabindex keeps every key in Safari's Tab order. -->
<Button type="button" tabindex="0" class="calc-key calc-key-{key.role} {pending ? 'calc-key-pending' : ''}"
  data-testid={key.testid} data-action={key.action} aria-label={name}
  aria-pressed={key.action === 'op' ? String(pending) : undefined}
  style="--key-glyph: {size}px" onclick={() => onpress(key.action, key.arg)}>
  {#if key.action === 'backspace'}
    <Icon f7="delete_left" aria-hidden="true" />
  {:else}
    <span aria-hidden="true">{label}</span>
  {/if}
</Button>
