<script>
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import ServiceOverview from './components/organisms/ServiceOverview.svelte';
  import EmptyState from './EmptyState.svelte';
  import { itemLink, namedInput } from './attachments.js';
  import {
    app, backLabel, capabilities, configure, currentFilter, editDescription, openMenu, perform, revertDescription,
    saveDescription, showList,
  } from './services.svelte.js';
  import {
    automatic, definition, description, restartLabel, restartPolicies, startAutomatically,
  } from './service.js';

  let record = $derived(app.detail);
  let offered = $derived(capabilities());
  let busy = $derived(!!app.busy);
  let facts = $derived(record?.ok ? definition(record) : null);
  let editable = $derived(offered.has('configure') && !busy);

  function moreMenu(event) {
    openMenu('More for service', [{ label: 'Restart', glyph: 'arrow_clockwise', run: () => perform('restart') }],
      event.currentTarget);
  }

  function restartMenu(event) {
    openMenu('Restart Policy', restartPolicies.map(([value, title]) => ({
      label: title, checked: value === record.restart_policy, run: () => configure({ restart_policy: value }),
    })), event.currentTarget);
  }

  function editKey(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveDescription({ returnFocus: true });
    } else if (event.key === 'Escape') {
      event.preventDefault();
      revertDescription();
    }
  }
</script>

{#snippet back()}
  <Link id="list-back" role="button" aria-label={'Back to ' + currentFilter().label} data-testid="list-back"
    onClick={() => showList()}>
    <Icon f7="chevron_left" aria-hidden="true" /><span>{backLabel()}</span>
  </Link>
{/snippet}
{#snippet barTitle()}<h2 id="inspector-title" class="sv-heading" tabindex="-1">Service</h2>{/snippet}
{#snippet more()}
  <Link role="button" aria-label="More for service" aria-haspopup="menu" disabled={busy}
    data-testid="detail-more" aria-disabled={String(busy)} tabindex={busy ? -1 : 0}
    onClick={busy ? undefined : moreMenu}>
    <Icon f7="ellipsis" aria-hidden="true" />
  </Link>
{/snippet}

<!-- The card's inspector: Service as its large title with More in the bar, the service's tile, name, reading and state,
     Start or Stop and Restart, then Settings and Definition. The phone reaches it from a row, with Back to the list. -->
<section id="inspector" class="sv-pane sv-detail" aria-labelledby="inspector-title" data-testid="inspector" inert={app.filtersOpen}>
  <Page pageContent={false}>
    <!-- From 700 the large title sits in the bar beside More, as on the iPad card. On the phone the bar holds Back and
         More, with the large title under it. -->
    <Navbar outline={false} class={app.compact ? undefined : 'sv-title-bar'} left={app.compact ? back : undefined}
      title={app.compact ? undefined : barTitle} right={record?.ok && offered.has('control') ? more : undefined} />
    <PageContent class="sv-fill" data-testid="detail">
      {#if app.compact}<h2 id="inspector-title" class="page-title sv-page-title" tabindex="-1">Service</h2>{/if}
      {#if !record}
        <EmptyState data-testid="detail-status" role="status" heading="h3" glyph={app.selection ? 'question' : 'gear_alt'}
          title={app.selection ? (app.detailMessage ? app.selection : 'Service Not Found') : 'No Service Selected'}
          message={app.detailMessage || 'Select an approved service to see its status and settings.'} />
      {:else}
        <ServiceOverview {record} pendingUnit={app.busy} controllable={offered.has('control')}
          message={app.detailMessage} error={app.actionError} onAction={perform} />
        {#if facts}
          <section aria-labelledby="settings-title">
            <BlockTitle><h4 id="settings-title" class="sv-heading">Settings</h4></BlockTitle>
            <List inset strong dividers class="sv-settings">
              <ListItem title="Start Automatically">
                {#snippet after()}
                  {#if offered.has('configure')}
                    <Toggle class="sv-toggle" checked={automatic(record)} disabled={!editable} data-testid="setting-autostart"
                      onChange={event => configure({ enabled: event.target.checked ? 'enabled' : 'disabled' })}
                      {@attach namedInput('Start Automatically')} />
                  {:else}
                    {startAutomatically(record)}
                  {/if}
                {/snippet}
              </ListItem>
              <ListItem title="Restart Policy">
                {#snippet after()}
                  {#if offered.has('configure') && record.restart_policy}
                    <!-- A pop-up button, as the card draws it: the choice in the tint, then its chevrons. -->
                    <Link role="button" aria-haspopup="menu" aria-label={'Restart Policy: ' + restartLabel(record)}
                      disabled={!editable} data-testid="setting-restart" aria-disabled={String(!editable)}
                      tabindex={editable ? 0 : -1} onClick={editable ? restartMenu : undefined}>
                      {restartLabel(record)}<Icon f7="chevron_up_chevron_down" size={13} aria-hidden="true" />
                    </Link>
                  {:else}
                    {restartLabel(record)}
                  {/if}
                {/snippet}
              </ListItem>
              {#if offered.has('configure') && (app.editingDescription || app.descriptionDraft !== null)}
                <ListInput label="Description" inlineLabel type="text" inputId="description-input" placeholder="None"
                  value={app.descriptionDraft ?? record.description ?? ''} maxlength={1000} disabled={!editable}
                  inputStyle="text-align: end" data-testid="setting-description-field"
                  onInput={event => { app.descriptionDraft = event.target.value; }} onBlur={() => saveDescription()}
                  onkeydown={editKey} {@attach namedInput('Description')} />
              {:else if offered.has('configure')}
                <!-- The card's description, wrapping at the trailing edge. Choosing the row edits it in place (decision 010). -->
                <ListItem link="#" noChevron title="Description" onClick={editable ? editDescription : undefined}
                  {@attach itemLink({ id: 'description-row', 'data-testid': 'setting-description', role: 'button',
                    'aria-disabled': String(!editable), 'aria-label': 'Description: ' + description(record) })}>
                  {#snippet after()}<span class="sv-value">{record.description || 'None'}</span>{/snippet}
                </ListItem>
              {:else}
                <ListItem title="Description">
                  {#snippet after()}<span class="sv-value">{description(record)}</span>{/snippet}
                </ListItem>
              {/if}
            </List>
            {#if offered.has('configure')}
              {#if app.descriptionDraft !== null}<BlockFooter>Return saves the description. Escape puts it back.</BlockFooter>{/if}
            {:else}
              <BlockFooter>This service manager does not change these settings.</BlockFooter>
            {/if}
          </section>
          <section aria-labelledby="definition-title">
            <BlockTitle><h4 id="definition-title" class="sv-heading">Definition</h4></BlockTitle>
            <List inset strong dividers class="sv-definition">
              {#each facts as [name, value, mono] (name)}
                <ListItem title={name}>
                  {#snippet after()}<span class="sv-value" class:sv-mono={mono}>{value}</span>{/snippet}
                </ListItem>
              {/each}
            </List>
          </section>
        {/if}
      {/if}
    </PageContent>
  </Page>
</section>
