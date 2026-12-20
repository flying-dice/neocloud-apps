<script lang="ts">
  import { app } from './store.svelte.ts';

  // iPad: the expand arrows at the leading edge of the item's bar give the skill (or a file of it) the whole window,
  // and the collapse arrows bring the list back (rule 19, story 014). A file keeps them beside its back button.
</script>

<nc-bar-item placement="leading" image={app.expanded ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
  aria-label={app.expanded ? 'Exit Full Screen' : 'Full Screen'} data-testid="expand" onclick={() => (app.expanded = !app.expanded)}></nc-bar-item>
