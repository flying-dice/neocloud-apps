<script>
  import Icon from 'framework7-svelte/components/icon.svelte';

  let { title, tag, noteId } = $props();
  const dated = $derived(/^(\d{4}-\d\d-\d\d|\d{1,2} \p{L}{3,9} \d{4})$/u.test(title));

  // The first tag determines the colour and symbol. Dated titles replace only the symbol.
  const tiles = [['green', 'doc_text_fill'], ['orange', 'doc_richtext'], ['tint', 'creditcard'],
    ['blue', 'text_quote'], ['purple', 'square_stack_3d_up_fill']];
  const index = $derived(tag ? Array.from(tag).reduce((sum, char) => (sum * 31 + char.codePointAt(0)) % 10007, 0)
    % tiles.length : 2);
  const [tone, glyph] = $derived(tiles[index]);
</script>

<span class="nb-tile" data-tone={tone} data-testid={'note-tile-' + noteId}>
  <Icon f7={dated ? 'calendar' : glyph} aria-hidden="true" />
</span>
