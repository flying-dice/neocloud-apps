<script>
  let { time, wide, noteId } = $props();
</script>

<span class:notes-time={!wide} data-testid={'notes-time-' + noteId}>{time}</span>
