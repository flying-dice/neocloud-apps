<script lang="ts">
  import Footer from './Footer.svelte';
  import FieldRow from './FieldRow.svelte';
  import { dockerAddressError, portError } from './model.ts';
  import { app, canSaveSetting, saveSetting } from './store.svelte.ts';
  import type { SettingPage } from './types.ts';

  // A setting's own page: the port for hostnames, one field checked as typed; or which Docker, one of two choices with
  // the other machine's address under Another Machine, as Configure Proxy's Manual shows its fields. Save in the bar
  // once it is a new, valid value; going back discards what was typed (stories 011, 012).
  let { page }: { page: SettingPage } = $props();

  const error = $derived(page.kind === 'port' ? portError(page.draft, app.sites) : page.choice === 'another' ? dockerAddressError(page.draft) : null);
  const DOCKER_FOOTER = 'The server is one container on this Docker. It’s removed when no site is on, and rebuilt whenever anything changes.';
</script>


<nc-screen title={page.kind === 'port' ? 'Port for Hostnames' : 'Docker'} data-screen="setting" data-testid="setting">
  <nc-bar-item title="Save" prominent data-testid="save-setting" disabled={!canSaveSetting(page) || undefined} onclick={saveSetting}></nc-bar-item>
  <nc-list>
    {#if page.kind === 'port'}
      <nc-section>
        <FieldRow label="Port" value={page.draft} placeholder="80" keyboard="numberPad" warning={!!error} oninput={value => (page.draft = value)} />
        <Footer text={error ?? 'Every hostname is served on this port. At 80, addresses are plain names, like blog.home. No site can take it as its own port.'} warning={!!error} />
      </nc-section>
    {:else}
      <nc-section footer={DOCKER_FOOTER}>
        <nc-row text="This Machine" accessory={page.choice === 'this' ? 'checkmark' : 'none'} data-testid="docker-this"
          aria-selected={page.choice === 'this'} onselect={() => (page.choice = 'this')}></nc-row>
        <nc-row text="Another Machine" accessory={page.choice === 'another' ? 'checkmark' : 'none'} data-testid="docker-another"
          aria-selected={page.choice === 'another'} onselect={() => (page.choice = 'another')}></nc-row>
      </nc-section>
      {#if page.choice === 'another'}
        <nc-section>
          <FieldRow label="Address" value={page.draft} placeholder="tcp://192.168.1.20:2375" keyboard="URL" warning={!!error} oninput={value => (page.draft = value)} />
          <Footer text={error ?? 'The other machine’s Docker, like tcp://192.168.1.20:2375. Folders are checked only on this machine’s Docker.'} warning={!!error} />
        </nc-section>
      {/if}
    {/if}
  </nc-list>
</nc-screen>

