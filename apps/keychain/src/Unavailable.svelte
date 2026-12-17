<script>
  import EmptyState from './EmptyState.svelte';
  import KeyGlyph from './KeyGlyph.svelte';

  let { glyph, text, ...rest } = $props();
</script>

{#snippet key()}<KeyGlyph size={44} />{/snippet}
<EmptyState {glyph} symbol={glyph === 'key' ? key : undefined} message={text} {...rest} />
