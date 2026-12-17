<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import { retry } from './todos.svelte.js';
</script>

<!-- A change that did not save (story 009): the message, with Retry at the trailing edge, above the rows -->
<p class="td-warning" role="status">
  <span>Changes didn’t save.</span>
  <Button type="button" small class="td-inline-button" onclick={retry}>Retry</Button>
</p>
