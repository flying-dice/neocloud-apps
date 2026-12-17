<script>
  import { clock, logTime, longTime } from '../../telemetry.js';

  let { line, expanded = false } = $props();
  let iso = $derived(logTime(line));
</script>

<time class={expanded ? 'tl-secondary' : 'tl-trailing'} datetime={iso} title={expanded ? undefined : longTime(iso)}
  data-testid="log-timestamp">{expanded ? longTime(iso) : clock(iso)}</time>
