<script>
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import ServiceState from '../atoms/ServiceState.svelte';
  import { nativeDisabled } from '../../attachments.js';
  import { detailLine, isUp, look } from '../../service.js';

  let { record, pendingUnit = '', controllable, message = '', error = '', onAction } = $props();
  const { tone, symbol } = $derived(look(record));
  const busy = $derived(Boolean(pendingUnit));
</script>

<header class="sv-header" data-testid="service-header">
  <span class="sv-tile sv-tile--large" data-tone={tone}><Icon f7={symbol} aria-hidden="true" /></span>
  <div class="sv-header-text">
    <h3 class="sv-header-title">{record.unit}</h3>
    {#if pendingUnit === record.unit}
      <p class="sv-header-reading"><Preloader size={14} /> <span>Waiting for the operating system</span></p>
    {:else}
      <p class="sv-header-reading">{detailLine(record)}</p>
    {/if}
  </div>
  <ServiceState {record} testId="detail-state" />
</header>
{#if message}<p class="sv-note" role="status" data-testid="detail-message">{message}</p>{/if}
{#if record.ok && controllable}
  <div class="sv-actions" data-testid="actions">
    <span><Button type="button" small fill round disabled={busy} {@attach nativeDisabled(busy)} data-testid="action-toggle"
      onClick={() => onAction(isUp(record) ? 'stop' : 'start')}>
      <Icon f7={isUp(record) ? 'stop_circle' : 'play_circle'} size={15} aria-hidden="true" />{isUp(record) ? 'Stop' : 'Start'}
    </Button></span>
    <span><Button type="button" small tonal round disabled={busy} {@attach nativeDisabled(busy)} data-testid="action-restart" onClick={() => onAction('restart')}>
      <Icon f7="arrow_clockwise" size={15} aria-hidden="true" />Restart
    </Button></span>
  </div>
{/if}
{#if error}<p class="sv-note sv-note--error" role="alert" data-testid="action-error">{error}</p>{/if}
