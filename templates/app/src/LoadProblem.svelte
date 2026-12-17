<script>
  import { tick } from 'svelte';
  import EmptyState from './EmptyState.svelte';
  import { items, load } from './items.svelte.js';

  /** The items didn't load: the reason and Try Again, which is disabled while it reads. `focusTarget` returns the
   *  element to focus once the items arrive. */
  let { focusTarget, ...rest } = $props();

  // Disabling Try Again drops its focus. Put focus back where the reader can carry on: on Try Again if the read failed
  // again, otherwise on the page's title.
  async function retry(event) {
    const button = event?.currentTarget;
    await load();
    await tick();
    if (document.activeElement && document.activeElement !== document.body) return;
    (items.problem ? button : focusTarget?.())?.focus();
  }
</script>

<EmptyState glyph="exclamationmark_triangle" title="Items Didn’t Load" message={items.problem} actionLabel="Try Again" onAction={retry}
  actionDisabled={items.reading} {...rest} />
