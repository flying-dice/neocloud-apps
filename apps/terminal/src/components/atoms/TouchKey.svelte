<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';

  let { item, ctrl = false, onpress } = $props();
  const held = $derived(item.key === 'ctrl' && ctrl);
</script>

<Button type="button" tonal={!held} fill={held} class="tm-key" data-testid={'terminal-key-' + item.key}
  onclick={() => onpress(item.key)} aria-pressed={item.key === 'ctrl' ? String(ctrl) : undefined}
  aria-label={item.key === 'ctrl' ? (held ? 'Ctrl, on for next key' : 'Ctrl') : item.name}>
  {#if item.icon}<Icon f7={item.icon} aria-hidden="true" />{:else}{item.label}{/if}
</Button>
