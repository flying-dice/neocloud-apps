<script>
  /** The server's coloured dot; the sentence beside it always says the same (story 001). The card's system green is
   *  `--dn-green`. */
  let { tone } = $props();
</script>

<span class="dn-dot" data-tone={tone} aria-hidden="true"></span>
