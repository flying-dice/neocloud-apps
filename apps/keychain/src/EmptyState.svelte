<script>
  import Block from 'framework7-svelte/components/block.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';

  // Shared by NeoCloud collections and readers. Keep application behaviour at the call site.
  let { glyph, symbol, title, heading = 'h2', message, actionLabel, actionTestId, actionName,
    actionDisabled = false, onAction, ...rest } = $props();

  // Framework7 applies the disabled class. Also remove the native button from the tab order.
  const disable = disabled => button => { button.disabled = Boolean(disabled); };
</script>

<Block class="nc-empty" data-glyph={glyph} {...rest}>
  {#if symbol}{@render symbol()}{:else if glyph}<Icon f7={glyph} size={44} aria-hidden="true" />{/if}
  <svelte:element this={heading} class="nc-empty-title">{title}</svelte:element>
  {#if message}<p>{message}</p>{/if}
  {#if actionLabel}
    <Button type="button" fill round large class="nc-empty-action" tabindex="0" disabled={actionDisabled}
      data-testid={actionTestId} data-action={actionName} onClick={onAction}
      {@attach disable(actionDisabled)}>{actionLabel}</Button>
  {/if}
</Block>

<style>
  /* Only change the scroll container when it actually has an empty state. Long content
     can then grow past the fold without losing its first line or its action. */
  :global(.page-content:has(> .nc-empty)) { display: flex; flex-direction: column; }
  :global(.page-content:has(> .nc-empty) > *) { flex-shrink: 0; }
  :global(.nc-empty) {
    display: flex; flex: 1 0 auto; flex-direction: column; align-items: center; justify-content: center;
    margin: 0; padding: 24px calc(24px + var(--f7-safe-area-right)) 24px calc(24px + var(--f7-safe-area-left));
    color: var(--nc-caption); --f7-button-fill-text-color: var(--nc-action-ink, #fff); text-align: center; overflow-wrap: anywhere; gap: 8px;
  }
  :global(.dark .nc-empty) { --f7-button-fill-text-color: var(--nc-action-ink, #111); }
  .nc-empty-title { margin: 0; font-size: 20px; line-height: 25px; font-weight: 700; color: var(--f7-text-color); }
  p { margin: 0; max-width: min(100%, 32ch); text-wrap: balance; font-size: 15px; line-height: 20px; }
  :global(.nc-empty-action) {
    margin-top: 8px; width: auto; min-width: min(148px, 100%); max-width: 100%;
    --f7-button-large-height: 48px; --f7-button-large-font-size: 17px;
  }
</style>
