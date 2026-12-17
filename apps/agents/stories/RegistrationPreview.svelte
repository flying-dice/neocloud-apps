<script>
  import List from 'framework7-svelte/components/list.svelte';
  import RegistrationRow from '../src/components/molecules/RegistrationRow.svelte';

  let { agent } = $props();
  let selected = $state(null);
  let info = $state(null);
  let origin;

  function showInfo(id, sender) {
    info = id;
    origin = sender;
  }
  function close() {
    info = null;
    origin.focus();
  }
</script>

<div class="ag-sidebar registry">
  <List mediaList noChevron class="ag-agents" aria-label="Registered agents">
    <RegistrationRow {agent} current={selected === agent.id} expanded={info === agent.id}
      onchoose={id => { selected = id; }} oninfo={showInfo} />
  </List>
  {#if info}
    <div role="dialog" aria-label={agent.name} data-testid="registration-info">
      <p>{agent.folder}</p>
      <button type="button" data-testid="close-info" onclick={close}>Done</button>
    </div>
  {/if}
</div>

<style>
  .registry { max-width: 320px; background: var(--ag-grouped); padding: 12px; }
</style>
