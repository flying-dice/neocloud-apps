<script>
  import Link from 'framework7-svelte/components/link.svelte';
  import { pressable } from './elements.js';

  /** The verb at a sheet's trailing edge (Save, Add, Rename), in bold. While blocked it looks disabled, is announced as
   *  disabled and leaves the Tab order, and a press does nothing. */
  let { label, blocked, onPress, ...rest } = $props();
</script>

<Link class={blocked ? 'disabled' : ''} aria-disabled={blocked ? 'true' : undefined} {@attach pressable}
  {@attach el => { el.tabIndex = blocked ? -1 : 0; }} onClick={() => { if (!blocked) onPress(); }} {...rest}>
  <strong>{label}</strong>
</Link>
