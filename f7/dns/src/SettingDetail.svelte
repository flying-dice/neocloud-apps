<script>
  /** The chosen setting's editor (the prototype's SettingDetail), saved on its own (decision 008). */
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import DockerForm from './DockerForm.svelte';
  import EmptyState from './EmptyState.svelte';
  import { fieldInput, itemLink } from './attachments.js';
  import { app, backToSettings, checkSetting, connectDocker, dockerIssue, editSetting, offered, revertSetting, saveSetting,
    settingDirty, settingValue } from './dns.svelte.js';
  import { dockerLabel, settingIssue, upstreamList } from './dns.js';

  const fields = {
    port: { title: 'Port', key: 'Port', inputmode: 'numeric', maxlength: 5, placeholder: '53',
      hint: () => 'Other machines ask on port ' + app.board.settings.port + '. Devices on a network normally expect 53.' },
    upstream: { title: 'Upstream Servers', key: 'Servers', inputmode: 'url', maxlength: 400, placeholder: 'None: only your names are answered',
      hint: () => 'These are asked for every name that is not one of yours: their addresses, apart by commas.' },
  };
  let key = $derived(app.setting !== 'docker' || offered().has('docker') ? app.setting : '');
  let field = $derived(fields[key]);
  let value = $derived(field ? settingValue(key) : '');
  let error = $derived(field ? app.drafts[key]?.error ?? '' : '');
  let dirty = $derived(field ? settingDirty(key) : false);
  let servers = $derived(key === 'upstream' ? upstreamList(value) : []);
  let server = $derived(app.board?.server);
  let blocked = $derived(key === 'docker' ? app.busy || !!dockerIssue(app.docker.value)
    : app.busy || !dirty || !!settingIssue(key, value));

  function submitKey(event) {
    if (event.key !== 'Enter' || !event.target.matches('input')) return;
    event.preventDefault();
    void saveSetting(key);
  }
</script>

{#snippet backButton()}
  <Link iconOnly role="button" aria-label="Settings" title="Settings" data-action="back" data-testid="back-to-settings" onClick={backToSettings}>
    <Icon f7="chevron_left" aria-hidden="true" />
  </Link>
{/snippet}
{#snippet barTitle()}
  <h2 id="setting-title" class="dn-heading" tabindex="-1" data-testid="setting-title">{key === 'docker' ? 'Docker' : field.title}</h2>
{/snippet}
{#snippet action()}
  <!-- Save, or Connect for Docker, in the bar: a disabled action leaves the Tab order and says it is disabled. -->
  <Link role="button" disabled={blocked} aria-disabled={String(blocked)} data-testid={key === 'docker' ? 'docker-connect' : 'setting-save'}
    onClick={() => (key === 'docker' ? connectDocker() : saveSetting(key))}>
    <strong>{key === 'docker' ? 'Connect' : 'Save'}</strong>
  </Link>
{/snippet}

<section id="setting-detail" class="dn-pane dn-detail" aria-label="Setting" data-testid="setting-detail" inert={app.navOpen}>
  <Page pageContent={false}>
    {#if key}
      <Navbar outline={false} left={app.compact ? backButton : undefined} title={barTitle} right={action} />
    {:else}
      <Navbar outline={false} />
    {/if}
    <PageContent class="dn-fill dn-page">
      {#if key === 'docker'}
        <section aria-labelledby="engine-title">
          <BlockTitle><h3 id="engine-title" class="dn-heading">Engine</h3></BlockTitle>
          <List inset strong dividers class="dn-engine" data-testid="docker-engine">
            {#each [['Docker', dockerLabel(server)], ['Version', server.docker?.version || 'Not Available'], ['Image', server.docker?.image || 'Not Available']] as [name, text] (name)}
              <ListItem title={name}>{#snippet after()}{text}{/snippet}</ListItem>
            {/each}
          </List>
        </section>
        <DockerForm connectRow={false} />
      {:else if key}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div id="setting-form" data-setting={key} onkeydown={submitKey}>
          <List inset strong class="dn-fields">
            {#key key}
              <ListInput label={field.key} type="text" inputmode={field.inputmode} maxlength={field.maxlength} {value}
                placeholder={field.placeholder} autocapitalize="off" autocorrect="off" spellcheck={false}
                class={'dn-mono-field' + (error ? ' dn-invalid' : '')} data-testid={'setting-' + key}
                onInput={event => editSetting(key, event.target.value)} onBlur={() => checkSetting(key)}
                {@attach fieldInput({ label: field.title, error, id: 'setting-' + key + '-input' })} />
            {/key}
          </List>
          {#if error}
            <BlockFooter class="dn-error" role="alert">{error}</BlockFooter>
          {:else}
            <BlockFooter>{field.hint()}</BlockFooter>
          {/if}
        </div>
        {#if key === 'upstream'}
          {#if servers.length}
            <section aria-labelledby="servers-title">
              <BlockTitle><h3 id="servers-title" class="dn-heading">Servers</h3></BlockTitle>
              <List inset strong dividers class="dn-values" data-testid="upstream-servers">
                {#each servers as address (address)}
                  <ListItem>
                    {#snippet media()}<Icon f7="arrow_up_right_circle" aria-hidden="true" />{/snippet}
                    {#snippet title()}<span class="dn-mono">{address}</span>{/snippet}
                  </ListItem>
                {/each}
              </List>
            </section>
          {:else}
            <List inset strong class="dn-values" data-testid="upstream-servers">
              <ListItem title="No upstream servers">{#snippet media()}<Icon f7="nosign" aria-hidden="true" />{/snippet}</ListItem>
            </List>
            {#if !error}<BlockFooter>With none, the server answers only your own names.</BlockFooter>{/if}
          {/if}
        {/if}
        {#if dirty}
          <List inset strong class="dn-tinted">
            <ListItem link="#" noChevron title="Revert" disabled={app.busy} onClick={() => revertSetting(key)}
              {@attach itemLink({ role: 'button', 'data-testid': 'setting-revert', 'aria-disabled': String(app.busy),
                tabindex: app.busy ? '-1' : undefined })}>
              {#snippet media()}<Icon f7="arrow_uturn_left" aria-hidden="true" />{/snippet}
            </ListItem>
          </List>
        {/if}
      {:else}
        <EmptyState glyph="gear_alt" title="No Setting Selected" message="Choose a setting to change it." data-testid="setting-empty" />
      {/if}
    </PageContent>
  </Page>
</section>
