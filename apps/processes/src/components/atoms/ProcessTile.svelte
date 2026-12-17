<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { glyph } from '../../icons.js';

  let { symbol, inspector = false } = $props();
</script>

<span class="processes-tile" class:processes-inspector-tile={inspector} aria-hidden="true" data-testid="process-tile">
  <Icon f7={glyph(symbol)} />
</span>
