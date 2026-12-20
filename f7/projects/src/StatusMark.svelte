<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { statusLook } from './project.js';

  /** A lane's status glyph in its tone. Framework7 Icons has no dashed circle, so To Do's is drawn (style.css). */
  let { status } = $props();
  let look = $derived(statusLook[status]);
</script>

<span class="pj-status" data-tone={look.tone} aria-hidden="true">
  {#if look.symbol}<Icon f7={look.symbol} size={17} />{:else}<span class="pj-dashed"></span>{/if}
</span>
