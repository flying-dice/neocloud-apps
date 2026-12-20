<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import ContainerState from '../atoms/ContainerState.svelte';
  import { nativeDisabled } from '../../attachments.js';
  import { READ_ONLY, isUp, stackOf, stackTitle } from '../../container.js';

  let { record, pendingId = '', controllable, restartable, error = '', onAction } = $props();
  const busy = $derived(Boolean(pendingId));
  const stack = $derived(stackOf(record));
</script>

<header data-testid="container-header" class="ct-hero">
  <span class="ct-tile ct-tile--large"><Icon f7="cube_fill" aria-hidden="true" /></span>
  <div class="ct-hero-text">
    <h3 class="ct-hero-title">{record.name}</h3>
    <p class="ct-footnote ct-mono">{record.image || 'Image unavailable'}</p>
    {#if stack}
      <p class="ct-footnote"><Icon f7="square_stack_3d_up" size={12} aria-hidden="true" /><span data-testid="detail-stack">{stackTitle(stack)}</span></p>
    {/if}
  </div>
  <ContainerState {record} busy={pendingId === record.id} testId="detail-state" />
</header>
{#if controllable}
  <div class="ct-actions" data-testid="actions">
    <span><Button type="button" small tonal round class="ct-action" disabled={busy} data-testid="action-toggle"
      onClick={() => onAction(record.id, isUp(record) ? 'stop' : 'start')} {@attach nativeDisabled(busy)}>
      <Icon f7={isUp(record) ? 'stop' : 'play_fill'} size={15} aria-hidden="true" />{isUp(record) ? 'Stop' : 'Start'}
    </Button></span>
    {#if restartable}
      <span><Button type="button" small tonal round class="ct-action" disabled={busy || !isUp(record)} data-testid="action-restart"
        onClick={() => onAction(record.id, 'restart')} {@attach nativeDisabled(busy || !isUp(record))}>
        <Icon f7="arrow_clockwise" size={15} aria-hidden="true" />Restart
      </Button></span>
    {/if}
  </div>
{:else}
  <p class="ct-note" data-testid="read-only-note">{READ_ONLY}</p>
{/if}
{#if error}<p class="ct-note ct-error" role="alert" data-testid="action-error">{error}</p>{/if}
