<script>
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import LogTimestamp from '../atoms/LogTimestamp.svelte';
  import { linkClick, rowLink } from '../../attachments.js';
  import { logKey } from '../../operator-logs.js';
  import { severityTone, titleCase } from '../../telemetry.js';

  let { logs, selection, compact, chooseLog } = $props();
</script>

<List mediaList inset={compact} strong={compact} dividers={compact} class="tl-rows nc-records" aria-label="Log records" id="log-list" data-testid="log-list">
  {#each logs as line (logKey(line))}
    {@const key = logKey(line)}
    <ListItem link="#" noChevron={!compact}
      {@attach linkClick(() => chooseLog(line))}
      {@attach rowLink(compact, 'log-' + key.replace(':', '-'), 'log-row', key === selection,
        { 'data-log-id': line.id, 'data-writer': line.app, 'data-level': line.level })}>
      {#snippet title()}<span class="tl-mono call">{line.message}</span>{/snippet}
      {#snippet subtitle()}
        <span class="tl-line">
          <span><span class="tl-tone" data-tone={severityTone[line.level]}>{titleCase(line.level)}</span> · {line.app}</span>
          <LogTimestamp {line} />
        </span>
      {/snippet}
    </ListItem>
  {/each}
</List>
