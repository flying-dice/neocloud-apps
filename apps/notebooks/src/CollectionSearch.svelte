<script>
  import Searchbar from 'framework7-svelte/components/searchbar.svelte';

  // Forward search behaviour and accessibility attachments to the Framework7 field.
  let { class: name = '', ...props } = $props();
</script>

<Searchbar inline customSearch backdrop={false} disableButton={false} class={'nc-search ' + name} {...props} />

<style>
  :global(.nc-search) {
    --f7-glass-shadow: none;
    --f7-searchbar-inline-input-height: var(--nc-action);
    --f7-searchbar-inline-input-border-radius: 22px;
    --f7-searchbar-inline-input-font-size: var(--nc-body);
    --f7-searchbar-input-bg-color: rgb(118 118 128 / 12%);
    --f7-searchbar-placeholder-color: var(--nc-caption);
    --f7-searchbar-search-icon-color: var(--f7-searchbar-placeholder-color);
  }
  :global(.dark .nc-search) {
    --f7-searchbar-input-bg-color: #1c1c1e;
  }
  :global(.nc-count) {
    margin: 0; padding: 0 calc(var(--nc-gutter) + var(--f7-safe-area-right)) 8px calc(var(--nc-gutter) + var(--f7-safe-area-left));
    font-size: 15px; line-height: 20px; font-weight: 400; color: var(--nc-caption);
  }

  :global(.nc-search-inset) {
    margin: 0 calc(var(--nc-gutter) + var(--f7-safe-area-right)) 0 calc(var(--nc-gutter) + var(--f7-safe-area-left));
    width: auto;
  }
</style>
