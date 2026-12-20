<script>
  import ProcessTile from '../atoms/ProcessTile.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Chip from 'framework7-svelte/components/chip.svelte';
  import { glyph } from '../../icons.js';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { disabledWhen } from '../../elements.js';
  import { displayName, look, subtitle } from '../../process.js';

  let { row, current, scope, reason, result = null, onRequest } = $props();
  const { state, tone, badge, symbol } = $derived(look(row, current));
  const endings = [['terminate', 'Terminate', 'xmark_circle'], ['force-terminate', 'Force Terminate', 'hand_raised']];
</script>

<header data-testid="process-header" class="processes-inspector-header">
  <ProcessTile {symbol} inspector />
  <div class="processes-inspector-name">
    <h3 class="processes-name" data-testid="process-name">{displayName(row)}</h3>
    <p class="processes-subtitle">{subtitle(row, scope)}</p>
  </div>
  <Chip class="processes-state" data-tone={tone} data-testid="process-state" text={state}>
    {#snippet media()}<Icon aria-hidden="true" f7={glyph(badge)} />{/snippet}
  </Chip>
</header>
<div class="processes-actions">
  {#each endings as [how, label, icon] (how)}
    <Button round tonal small color="red" type="button" class="processes-ending" data-testid={how}
      aria-describedby={reason ? 'ending-reason' : undefined} {@attach disabledWhen(reason)}
      onClick={() => onRequest(how)}>
      <Icon aria-hidden="true" f7={icon} /><span>{label}</span>
    </Button>
  {/each}
</div>
{#if reason}<BlockFooter id="ending-reason" data-testid="ending-reason">{reason}</BlockFooter>{/if}
{#if result}
  <List strong inset class="processes-result">
    <ListItem title={result.text} role="status" data-testid="ending-result">
      {#snippet media()}
        <Icon aria-hidden="true" f7={result.ok ? 'checkmark_circle_fill' : 'exclamationmark_triangle_fill'}
          color={result.ok ? 'primary' : 'red'} />
      {/snippet}
    </ListItem>
  </List>
{/if}
