<script>
  import TouchKey from '../atoms/TouchKey.svelte';
  import { touchKeys } from '../../session.js';

  let { usable, ctrl, onpress } = $props();
</script>

<!-- A pointer on a key must leave focus and the software keyboard with the terminal. -->
<div class="tm-keys" role="group" aria-label="Terminal keys" data-testid="terminal-keys" hidden={!usable}
  onpointerdown={event => { if (event.target.closest('button')) event.preventDefault(); }}>
  {#each touchKeys as item (item.key)}
    <TouchKey {item} {ctrl} {onpress} />
  {/each}
</div>
