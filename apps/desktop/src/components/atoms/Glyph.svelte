<script>
  /** A Framework7 Icons glyph (the icon font, not the framework), drawn rather than written: the element's text stays
   *  empty, so a tile's or row's text is only its label for the checks and assistive technology. */
  let { name, size = 20 } = $props();
</script>

<i class="glyph" data-glyph={name} style:--glyph-size="{size}px" aria-hidden="true"></i>

<style>
  .glyph {
    display: inline-block; width: var(--glyph-size); height: var(--glyph-size); font: normal 400 var(--glyph-size)/1 'Framework7 Icons';
    letter-spacing: normal; text-transform: none; white-space: nowrap; direction: ltr; font-feature-settings: 'liga';
    -webkit-font-smoothing: antialiased; text-align: center; font-style: normal;
  }
  .glyph::before { content: attr(data-glyph); }
</style>
