<script>
  /** Another Docker's address. Overview offers Connect as a row; the Docker setting has it in its bar (the prototype). */
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import { fieldInput, itemLink } from './attachments.js';
  import { app, connectDocker, dockerIssue, editDocker } from './dns.svelte.js';

  let { connectRow = true } = $props();
  let blocked = $derived(app.busy || !!dockerIssue(app.docker.value));
</script>

<form aria-labelledby="docker-form-title" novalidate data-testid="docker-form"
  onsubmit={event => { event.preventDefault(); void connectDocker(); }}>
  <BlockTitle><h2 id="docker-form-title" class="dn-heading">Use another Docker</h2></BlockTitle>
  <List inset strong dividers class="dn-fields">
    <ListInput label="Address" type="url" inputmode="url" placeholder="This machine" value={app.docker.value} maxlength={200}
      autocapitalize="off" autocorrect="off" spellcheck={false} class={'dn-mono-field' + (app.docker.error ? ' dn-invalid' : '')}
      data-testid="docker-address" onInput={event => editDocker(event.target.value)}
      onBlur={() => { app.docker.error = dockerIssue(app.docker.value); }}
      {@attach fieldInput({ label: 'Docker address', error: app.docker.error })} />
    {#if connectRow}
      <!-- The prototype's Connect row, in the tint: a disabled row leaves the Tab order and says it is disabled. -->
      <ListItem link="#" noChevron title="Connect" class="dn-tinted" disabled={blocked}
        onClick={() => { if (!blocked) void connectDocker(); }}
        {@attach itemLink({ role: 'button', 'data-testid': 'docker-connect', 'aria-disabled': String(blocked),
          tabindex: blocked ? '-1' : undefined })} />
    {/if}
  </List>
  {#if app.docker.error}
    <BlockFooter class="dn-error" role="alert">{app.docker.error}</BlockFooter>
  {:else}
    <BlockFooter>Leave empty to use this machine.</BlockFooter>
  {/if}
</form>
