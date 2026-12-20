<script>
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Segmented from 'framework7-svelte/components/segmented.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import Toggle from 'framework7-svelte/components/toggle.svelte';
  import Preloader from 'framework7-svelte/components/preloader.svelte';
  import Sheet from './Sheet.svelte';
  import { describedField, itemLink, namedInput, submitOnEnter } from './attachments.js';
  import { restartPolicies } from './container-form.js';
  import { addRow, create, dismissCreate, formCheck, removeRow, sheets } from './docker-sheets.svelte.js';
  import { openMenu } from './transients.svelte.js';

  /** New Container (stories 007, 011): the image, name and command, the environment, ports, mounts and labels, how it
   *  runs and the rest, each group's hint or error under it (decision 008). */
  let form = $derived(sheets.form);
  let result = $derived(formCheck());
  let restartTitle = $derived(new Map(restartPolicies).get(form.restart));
  const groups = [
    ['env', 'Environment', 'Variable', 'Add Variable'], ['ports', 'Ports', 'Port', 'Add Port'],
    ['mounts', 'Mounts', 'Mount', 'Add Mount'], ['labels', 'Labels', 'Label', 'Add Label'],
  ];

  /** The group whose footer explains a field's error. */
  const groupOf = key => ({ entrypoint: 'command', retries: 'run', network: 'run', workdir: 'other', user: 'other', hostname: 'other' })[key]
    ?? key.split('.')[0];

  function restartMenu(event) {
    openMenu('Restart Policy', restartPolicies.map(([value, title]) => ({
      label: title, checked: value === sheets.form.restart, run: () => { sheets.form.restart = value; },
    })), event.currentTarget);
  }
</script>

{#snippet cancel()}
  <Link role="button" disabled={sheets.creating} aria-disabled={String(sheets.creating)} data-testid="create-cancel" onClick={dismissCreate}>Cancel</Link>
{/snippet}
{#snippet submit()}
  {#if sheets.creating}
    <span class="ct-bar-busy"><Preloader size={20} data-testid="create-busy" /></span>
  {:else}
    <Link role="button" disabled={!result.ready} aria-disabled={String(!result.ready)} data-testid="create-submit" onClick={() => create()}>
      <strong>Create</strong>
    </Link>
  {/if}
{/snippet}

{#snippet field(key, label, value, set, { placeholder = 'Optional', secure = false, testid = 'create-' + key } = {})}
  {@const message = result.fields.has(key) ? result.errors[groupOf(key)] ?? '' : null}
  <ListInput {label} type={secure ? 'password' : 'text'} {placeholder} {value} disabled={sheets.creating} autocapitalize="off"
    autocorrect="off" spellcheck={false} class={message !== null ? 'ct-invalid' : undefined} data-testid={testid}
    onInput={event => set(event.target.value)} {@attach describedField(label, message, message !== null)} />
{/snippet}

{#snippet toggle(label, checked, set, testid)}
  <ListItem title={label}>
    {#snippet after()}
      <Toggle class="ct-toggle" {checked} disabled={sheets.creating} data-testid={testid}
        onChange={event => set(event.target.checked)} {@attach namedInput(label)} />
    {/snippet}
  </ListItem>
{/snippet}

{#snippet choice(label, options, chosen, set)}
  <ListItem title={label}>
    {#snippet after()}
      <Segmented strong small class="ct-choice" role="group" aria-label={label}>
        {#each options as [value, title] (value)}
          <Button type="button" small active={chosen === value} aria-pressed={String(chosen === value)} onClick={() => set(value)}>{title}</Button>
        {/each}
      </Segmented>
    {/snippet}
  </ListItem>
{/snippet}

{#snippet footer(group, hint)}
  {#if result.errors[group]}
    <BlockFooter class="ct-error" data-testid={'create-error-' + group}>{result.errors[group]}</BlockFooter>
  {:else if hint}
    <BlockFooter>{hint}</BlockFooter>
  {/if}
{/snippet}

<Sheet id="create" title="New Container" testid="create-sheet" focus="[data-testid=create-image] input" left={cancel} right={submit}
  class="ct-sheet--wide">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="ct-form" onkeydown={submitOnEnter(() => create())}>
    {#if sheets.banner}<p class="ct-banner" role="alert" data-testid="create-banner">{sheets.banner}</p>{/if}

    <List inset strong dividers class="ct-fields">
      {@render field('image', 'Image', form.image, text => { sheets.form.image = text; }, { placeholder: 'Required, like nginx:1.29' })}
    </List>
    {@render footer('image', 'The image to run. Docker pulls it when it isn’t here yet.')}
    <List inset strong dividers class="ct-fields">
      {@render field('name', 'Name', form.name, text => { sheets.form.name = text; })}
    </List>
    {@render footer('name', 'Leave empty and Docker picks a name.')}
    <List inset strong dividers class="ct-fields">
      {@render field('command', 'Command', form.command, text => { sheets.form.command = text; })}
      {@render field('entrypoint', 'Entrypoint', form.entrypoint, text => { sheets.form.entrypoint = text; })}
    </List>
    {@render footer('command', 'Leave both empty to use the image’s own.')}

    {#each groups as [group, title, noun, add] (group)}
      <section aria-labelledby={'create-' + group + '-title'}>
        <BlockTitle><h3 id={'create-' + group + '-title'} class="ct-heading">{title}</h3></BlockTitle>
        <List inset strong dividers class="ct-fields" data-testid={'create-' + group}>
          {#each form[group] as row, index (index)}
            <ListItem title={noun + ' ' + (index + 1)} class="ct-row-head">
              {#snippet after()}
                <Button type="button" small color="red" aria-label={'Remove ' + noun.toLocaleLowerCase() + ' ' + (index + 1)}
                  onClick={() => removeRow(group, index)}>Remove</Button>
              {/snippet}
            </ListItem>
            {#if group === 'env' || group === 'labels'}
              {@render field(`${group}.${index}.name`, 'Name', row.name, text => { row.name = text; }, { placeholder: '', testid: `create-${group}-${index}-name` })}
              {@render field(`${group}.${index}.value`, 'Value', row.value, text => { row.value = text; },
                { placeholder: '', secure: group === 'env' && !form.showValues, testid: `create-${group}-${index}-value` })}
            {:else if group === 'ports'}
              {@render field(`ports.${index}.address`, 'Host IP', row.address, text => { row.address = text; }, { placeholder: 'Any address', testid: `create-ports-${index}-address` })}
              {@render field(`ports.${index}.host`, 'Host Port', row.host, text => { row.host = text; }, { testid: `create-ports-${index}-host` })}
              {@render field(`ports.${index}.container`, 'Container', row.container, text => { row.container = text; }, { placeholder: 'Required', testid: `create-ports-${index}-container` })}
              {@render choice('Protocol', [['tcp', 'TCP'], ['udp', 'UDP']], row.protocol, value => { row.protocol = value; })}
            {:else}
              {@render choice('Kind', [['folder', 'Folder'], ['volume', 'Volume']], row.kind, value => { row.kind = value; })}
              {@render field(`mounts.${index}.source`, row.kind === 'folder' ? 'Folder' : 'Volume', row.source, text => { row.source = text; },
                { placeholder: row.kind === 'folder' ? '/srv/data' : 'data', testid: `create-mounts-${index}-source` })}
              {@render field(`mounts.${index}.target`, 'Target', row.target, text => { row.target = text; }, { placeholder: '/data', testid: `create-mounts-${index}-target` })}
              {@render toggle('Read-Only', row.readOnly, on => { row.readOnly = on; }, `create-mounts-${index}-readonly`)}
            {/if}
          {/each}
          {#if group === 'env' && form.env.length}
            {@render toggle('Show Values', form.showValues, on => { sheets.form.showValues = on; }, 'create-show-values')}
          {/if}
          {#if group === 'ports'}
            {@render toggle('Publish Every Exposed Port', form.publishAll, on => { sheets.form.publishAll = on; }, 'create-publish-all')}
          {/if}
          <ListItem link="#" noChevron title={add} class="ct-add-row" onClick={() => addRow(group)}
            {@attach itemLink({ 'data-testid': 'create-add-' + group, role: 'button', 'aria-label': add })}>
            {#snippet media()}<Icon f7="plus_circle_fill" size={20} class="ct-tinted" aria-hidden="true" />{/snippet}
          </ListItem>
        </List>
        {@render footer(group)}
      </section>
    {/each}

    <section aria-labelledby="create-run-title">
      <BlockTitle><h3 id="create-run-title" class="ct-heading">Running</h3></BlockTitle>
      <List inset strong dividers class="ct-fields">
        {@render field('network', 'Network', form.network, text => { sheets.form.network = text; }, { placeholder: 'Required' })}
        <ListItem link="#" noChevron title="Restart Policy" onClick={restartMenu}
          {@attach itemLink({ 'data-testid': 'create-restart', role: 'button', 'aria-haspopup': 'menu',
            'aria-label': 'Restart Policy, ' + restartTitle }, form.restart)}>
          {#snippet after()}
            <span class="ct-menu-value">{restartTitle}<Icon f7="chevron_up_chevron_down" size={12} aria-hidden="true" /></span>
          {/snippet}
        </ListItem>
        {#if form.restart === 'on-failure'}
          {@render field('retries', 'Retries', form.retries, text => { sheets.form.retries = text; }, { placeholder: 'No limit' })}
        {/if}
        {@render toggle('Start Now', form.startNow, on => { sheets.form.startNow = on; }, 'create-start-now')}
      </List>
      {@render footer('run', form.startNow ? '' : 'The container is created and not started.')}
    </section>
    <section aria-labelledby="create-other-title">
      <BlockTitle><h3 id="create-other-title" class="ct-heading">Other</h3></BlockTitle>
      <List inset strong dividers class="ct-fields">
        {@render field('workdir', 'Working Folder', form.workdir, text => { sheets.form.workdir = text; })}
        {@render field('user', 'User', form.user, text => { sheets.form.user = text; })}
        {@render field('hostname', 'Host Name', form.hostname, text => { sheets.form.hostname = text; })}
      </List>
      {@render footer('other')}
    </section>
  </div>
</Sheet>
