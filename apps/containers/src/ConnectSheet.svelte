<script>
  import Link from 'framework7-svelte/components/link.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import Sheet from './Sheet.svelte';
  import { describedField, submitOnEnter } from './attachments.js';
  import { addressProblem, connect, dismissConnect, sheets } from './docker-sheets.svelte.js';

  /** Choose Another Docker (story 018): the address, with why it cannot be used under it. */
  let problem = $derived(addressProblem());
</script>

{#snippet cancel()}
  <Link role="button" disabled={sheets.connecting} aria-disabled={String(sheets.connecting)} data-testid="connect-cancel" onClick={dismissConnect}>Cancel</Link>
{/snippet}
{#snippet submit()}
  {@const off = Boolean(problem) || sheets.connecting}
  <Link role="button" disabled={off} aria-disabled={String(off)} data-testid="connect-submit" onClick={() => connect()}><strong>Connect</strong></Link>
{/snippet}

<Sheet id="connect" title="Choose Docker" testid="connect-sheet" focus="[data-testid=docker-address] input" left={cancel} right={submit}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="ct-form" onkeydown={submitOnEnter(() => connect())}>
    {#if sheets.connectError}<p class="ct-banner" role="alert" data-testid="connect-banner">{sheets.connectError}</p>{/if}
    <List inset strong dividers class="ct-fields">
      <ListInput label="Address" type="text" placeholder="This Node" value={sheets.address} autocapitalize="off" autocorrect="off"
        spellcheck={false} class={problem ? 'ct-invalid' : undefined} data-testid="docker-address"
        onInput={event => { sheets.address = event.target.value; }} {@attach describedField('Docker address', problem)} />
    </List>
    {#if problem}
      <BlockFooter class="ct-error" data-testid="docker-address-error">{problem}</BlockFooter>
    {:else}
      <BlockFooter>A unix://, tcp:// or ssh:// address. Leave it empty for the Docker on this node.</BlockFooter>
    {/if}
  </div>
</Sheet>
