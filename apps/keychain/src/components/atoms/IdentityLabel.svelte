<script>
  import { middle } from '../../truncate.js';

  let { text } = $props();
</script>

<span class="kc-name" use:middle={text} data-testid="identity-label"></span>
