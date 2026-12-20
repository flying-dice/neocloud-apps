<script lang="ts">
  import { NCCellAccessory, NCFont, action, menu, presentMenu } from '@neocloud/kit';
  import { edits, sections, testid } from './fields.ts';
  import { formProblems } from './model.ts';
  import { app, formChanged, saveContainer } from './store.svelte.ts';
  import type { ContainerDraft, Pair } from './types.ts';

  // A container's settings (stories 007, 008, 009, 011), as Contacts' New Contact form: Cancel and Create (or Save) in
  // the bar, each setting a field with its small label above, repeating settings with a red − and a green ⊕ "add" row.
  // A problem is one sentence under its group, and only the field at fault (and its label) turns red.
  const sheet = $derived(app.sheet as Extract<typeof app.sheet, { kind: 'container' }>);
  const draft: ContainerDraft = $derived(sheet.draft);
  const mode = $derived(sheet.mode);
  const problems = $derived(formProblems(draft, app.containers.filter(c => c.id !== sheet.id).map(c => c.name)));
  const ready = $derived(!!draft.image && !Object.keys(problems).length && (mode !== 'edit' || formChanged()) && !sheet.saving);
  let showValues = $state(false);

  function cancel() {
    if (formChanged() && mode !== 'duplicate') app.alert = { kind: 'discard' };
    else sheet.closing = true;
  }
  function confirm() {
    if (!ready) return;
    if (mode === 'edit') app.alert = { kind: 'recreate' };
    else saveContainer();
  }

  const set = <K extends keyof ContainerDraft>(key: K) => (value: ContainerDraft[K]) => { sheet.draft[key] = value; };
  const MONO = NCFont.preferredFont('body').withDesign('monospaced');
  const SMALL = NCFont.preferredFont('subheadline');

  /** A pop-up of choices, as a Picker in a Form: the row's value trails its label; a tap opens the menu. */
  const popUp = (options: { value: string; label: string }[], current: string, onchange: (value: string) => void) => (cell: HTMLElement & { accessories?: unknown }) => {
    cell.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: options.map(option =>
      action({ title: option.label, identifier: option.value, state: option.value === current ? 'on' : 'off', handler: () => onchange(option.value) })) }))];
  };
  const imageMenu = (event: MouseEvent) => presentMenu(menu({ children: app.images.filter(i => i.name).map(image =>
    action({ title: image.name!, identifier: image.name!, handler: () => { sheet.draft.image = image.name!; } })) }), event.currentTarget as HTMLElement);
  const NETWORKS = $derived([...new Set([...app.networks.filter(n => n.name !== 'none').map(n => n.name), draft.network])].map(name => ({ value: name, label: name })));
  const RESTARTS = [{ value: 'no', label: 'Never' }, { value: 'always', label: 'Always' }, { value: 'unless-stopped', label: 'Unless Stopped' }, { value: 'on-failure', label: 'On Failure' }];
  const label = (value: string, options: { value: string; label: string }[]) => options.find(o => o.value === value)?.label ?? value;
  const portProblems = $derived(draft.ports.map((_, i) => problems[`port.${i}.container`] ?? problems[`port.${i}.host`]).filter(Boolean));
</script>

{#snippet field(name: string, labelText: string, value: string, placeholder: string, problem: string | undefined, options: { mono?: boolean; disabled?: boolean; autofocus?: boolean; menu?: boolean } = {})}
  <nc-row selectable="false">
    <span class="stacked" class:problem={!!problem}>
      <span class="caption">{labelText}</span>
      <span class="input">
        <nc-text-field border-style="none" placeholder={placeholder} accessibility-label={labelText.replace(/^\w/, l => l.toUpperCase()).replace(/ (\w)/g, (_, l) => ' ' + l.toUpperCase())}
          font={options.mono ? MONO : 'body'} autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no"
          text-color={problem ? 'systemRed' : undefined} disabled={options.disabled || undefined} autofocus={options.autofocus || undefined}
          {@attach testid(name)} {@attach edits(v => set(name as 'image')(v), value)}></nc-text-field>
        {#if options.menu}
          <!-- An image the Docker already holds, without typing it (story 007). -->
          <button type="button" class="choose" aria-label="Choose Image" onclick={imageMenu}>
            <nc-image-view image="chevron.up.chevron.down" tint-color="tintColor" point-size="15" aria-hidden="true"></nc-image-view>
          </button>
        {/if}
      </span>
    </span>
  </nc-row>
{/snippet}

{#snippet minus(labelText: string, onremove: () => void)}
  <button type="button" class="minus" aria-label={labelText} onclick={(event) => { event.stopPropagation(); onremove(); }}>
    <span aria-hidden="true"></span>
  </button>
{/snippet}

{#snippet add(title: string, onadd: () => void)}
  <nc-row aria-label={title} onselect={onadd}>
    <span class="add"><span class="plus" aria-hidden="true"></span><span>{title}</span></span>
  </nc-row>
{/snippet}

{#snippet pairs(title: string, noun: string, items: Pair[], secret: boolean, onchange: (items: Pair[]) => void)}
  <!-- `header` too, so the section keeps a header's spacing; the slotted one, with Show Values, is what shows. -->
  <nc-section header={title}>
    <div slot="header" class="header"><span>{title}</span>
      {#if secret && items.length}<button type="button" class="reveal" onclick={() => (showValues = !showValues)}>{showValues ? 'Hide Values' : 'Show Values'}</button>{/if}
    </div>
    {#each items as item, index (index)}
      {@const Noun = noun.replace(/^\w/, l => l.toUpperCase())}
      <nc-row selectable="false">
        <span class="pair">
          {@render minus(`Remove ${noun}`, () => onchange(items.filter((_, i) => i !== index)))}
          <nc-text-field class="pair-name" border-style="none" placeholder={secret ? 'NAME' : 'name'} accessibility-label={`${Noun} name`} font={MONO}
            autocapitalization-type="none" autocorrection-type="no" {@attach edits(v => { items[index].name = v; onchange(items); }, item.name)}></nc-text-field>
          <nc-text-field class="pair-value" border-style="none" placeholder="value" accessibility-label={`${Noun} value`} font={MONO}
            is-secure-text-entry={(secret && !showValues) || undefined} autocapitalization-type="none" autocorrection-type="no"
            {@attach edits(v => { items[index].value = v; onchange(items); }, item.value)}></nc-text-field>
        </span>
      </nc-row>
    {/each}
    {@render add(`add ${noun}`, () => onchange([...items, { name: '', value: '' }]))}
  </nc-section>
{/snippet}

<nc-sheet presented={!sheet.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="container-sheet"
  {@attach sections(Object.keys(problems).join())}
  is-modal-in-presentation={formChanged() || undefined} ondidAttemptToDismiss={cancel} ondidDismiss={() => (app.sheet = null)}>
  <nc-stack>
    <nc-screen title={mode === 'create' ? 'New Container' : mode === 'edit' ? 'Edit Container' : 'Duplicate Container'}>
      <nc-bar-item system-item="cancel" placement="leading" data-testid="cancel" onclick={cancel}></nc-bar-item>
      <nc-bar-item title={mode === 'edit' ? 'Save' : 'Create'} prominent data-testid="confirm" disabled={!ready || undefined} onclick={confirm}></nc-bar-item>
      <nc-list>
        <nc-section>
          {@render field('image', 'image', draft.image, 'postgres:17', problems.image, { autofocus: mode === 'create' && !sheet.original.image, menu: true })}
          {@render field('name', 'name', draft.name, mode === 'edit' ? sheet.original.name : 'Docker makes one up', problems.name, { disabled: mode === 'edit' })}
          {#if problems.image || problems.name}<div slot="footer" class="footer error">{problems.image ?? problems.name}</div>{/if}
        </nc-section>
        <nc-section>
          {@render field('command', 'command', draft.command, 'As the image says', undefined, { mono: true })}
          {@render field('entrypoint', 'entrypoint', draft.entrypoint, 'As the image says', undefined, { mono: true })}
        </nc-section>
        {@render pairs('Environment', 'variable', draft.variables, true, items => (sheet.draft.variables = items))}
        <nc-section header="Ports">
          {#each draft.ports as port, index (index)}
            <nc-row selectable="false">
              <span class="port">
                {@render minus('Remove port', () => (sheet.draft.ports = draft.ports.filter((_, i) => i !== index)))}
                <span class="port-fields">
                  <span class="port-line">
                    <nc-text-field class="host" border-style="none" placeholder="Host" accessibility-label="Host port" keyboard-type="numberPad"
                      text-color={problems[`port.${index}.host`] ? 'systemRed' : undefined} {@attach testid(`port-${index}-host`)}
                      {@attach edits(v => { sheet.draft.ports[index].host = v; }, port.host)}></nc-text-field>
                    <span class="arrow" aria-hidden="true">→</span>
                    <nc-text-field class="container" border-style="none" placeholder="Container" accessibility-label="Container port" keyboard-type="numberPad"
                      text-color={problems[`port.${index}.container`] ? 'systemRed' : undefined} {@attach testid(`port-${index}-container`)}
                      {@attach edits(v => { sheet.draft.ports[index].container = v; }, port.container)}></nc-text-field>
                    <button type="button" class="protocol" aria-label={`Protocol, ${port.proto.toUpperCase()}`}
                      onclick={(event) => presentMenu(menu({ options: ['singleSelection'], children: (['tcp', 'udp'] as const).map(proto =>
                        action({ title: proto.toUpperCase(), identifier: proto, state: port.proto === proto ? 'on' : 'off', handler: () => { sheet.draft.ports[index].proto = proto; } })) }), event.currentTarget)}>
                      <span>{port.proto.toUpperCase()}</span>
                      <nc-image-view image="chevron.up.chevron.down" tint-color="tintColor" point-size="11" aria-hidden="true"></nc-image-view>
                    </button>
                  </span>
                  <nc-text-field class="address" border-style="none" placeholder="Every host address" accessibility-label="Host address" font={SMALL}
                    {@attach edits(v => { sheet.draft.ports[index].address = v; }, port.address)}></nc-text-field>
                </span>
              </span>
            </nc-row>
          {/each}
          {@render add('add port', () => (sheet.draft.ports = [...draft.ports, { address: '', host: '', container: '', proto: 'tcp' }]))}
          <nc-row text="Publish Every Exposed Port" accessory="switch" on={draft.publishAll || undefined}
            onchange={(event: CustomEvent<{ on: boolean }>) => (sheet.draft.publishAll = event.detail.on)}></nc-row>
          {#if portProblems.length}<div slot="footer" class="footer error">{portProblems.join('\n')}</div>{/if}
        </nc-section>
        <nc-section header="Mounts">
          {#each draft.mounts as mount, index (index)}
            <nc-row selectable="false">
              <span class="mount">
                {@render minus('Remove mount', () => (sheet.draft.mounts = draft.mounts.filter((_, i) => i !== index)))}
                <span class="mount-fields">
                  <nc-segmented-control items="Volume,Folder" selected-segment-index={mount.volume ? 0 : 1}
                    onvalueChanged={(event: CustomEvent<{ selectedSegmentIndex?: number }>) => { sheet.draft.mounts[index].volume = (event.detail?.selectedSegmentIndex ?? 0) === 0; }}></nc-segmented-control>
                  <nc-text-field border-style="none" placeholder={mount.volume ? 'Volume name' : '/folder/on/the/host'} accessibility-label="Source" font={MONO}
                    autocapitalization-type="none" {@attach edits(v => { sheet.draft.mounts[index].source = v; }, mount.source)}></nc-text-field>
                  <nc-text-field border-style="none" placeholder="/path/in/the/container" accessibility-label="Target" font={MONO}
                    autocapitalization-type="none" {@attach edits(v => { sheet.draft.mounts[index].target = v; }, mount.target)}></nc-text-field>
                  <label class="read-only"><span>Read-Only</span>
                    <nc-switch is-on={mount.readOnly || undefined} accessibility-label="Read-Only"
                      onvalueChanged={(event: CustomEvent<{ isOn?: boolean }>) => { sheet.draft.mounts[index].readOnly = !!event.detail?.isOn; }}></nc-switch></label>
                </span>
              </span>
            </nc-row>
          {/each}
          {@render add('add mount', () => (sheet.draft.mounts = [...draft.mounts, { volume: true, source: '', target: '', readOnly: false }]))}
        </nc-section>
        <nc-section>
          <nc-row text="Network" value={draft.network} aria-label={`Network, ${draft.network}`} {@attach popUp(NETWORKS, draft.network, set('network'))}></nc-row>
          <nc-row text="Restart" value={label(draft.restart, RESTARTS)} aria-label={`Restart, ${label(draft.restart, RESTARTS)}`} {@attach popUp(RESTARTS, draft.restart, set('restart'))}></nc-row>
          {#if draft.restart === 'on-failure'}
            {@render field('retries', 'retries', draft.retries, 'No limit', problems.retries)}
          {/if}
          {#if problems.retries}<div slot="footer" class="footer error">{problems.retries}</div>{/if}
        </nc-section>
        {@render pairs('Labels', 'label', draft.labels, false, items => (sheet.draft.labels = items))}
        <nc-section header="Advanced">
          {@render field('workdir', 'working folder', draft.workdir, 'As the image says', problems.workdir, { mono: true })}
          {@render field('user', 'user', draft.user, 'As the image says', undefined)}
          {@render field('hostname', 'host name', draft.hostname, 'The container’s ID', undefined)}
          {#if problems.workdir}<div slot="footer" class="footer error">{problems.workdir}</div>{/if}
        </nc-section>
        <nc-section footer={mode === 'edit' ? `Saving removes “${sheet.original.name}” and makes it again. Anything it wrote outside a volume or a mounted folder is lost.`
          : mode === 'duplicate' ? 'The copy shares the original’s named volumes and folders, so it doesn’t start until you choose.' : undefined}>
          <nc-row text={mode === 'edit' ? 'Start After Saving' : 'Start Now'} accessory="switch" on={draft.start || undefined}
            onchange={(event: CustomEvent<{ on: boolean }>) => (sheet.draft.start = event.detail.on)}></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  /* Contacts' edit field (measured on the prototype's form): its label small and tinted over the field, 68 pt rows. */
  .stacked { display: grid; gap: 2px; width: 100%; padding: 13px 0; }
  .caption { font: var(--nc-font-subheadline); color: var(--nc-tint); }
  .problem .caption { color: var(--nc-color-system-red); }
  .input { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .input nc-text-field { flex: 1; min-width: 0; min-height: 22px; }
  .choose::before { content: ""; position: absolute; inset: -11px -14px; }
  .choose { position: relative; display: grid; place-items: center; width: 15px; height: 22px; padding: 0; border: 0; background: none; cursor: pointer; }
  .header { display: flex; justify-content: space-between; align-items: baseline; padding-top: 16px; padding-bottom: 6px; font: var(--nc-font-footnote); text-transform: uppercase;
    color: var(--nc-color-secondary-label); }
  .reveal { border: 0; padding: 0; background: none; font: var(--nc-font-subheadline); text-transform: none; color: var(--nc-tint); cursor: pointer; }
  .footer { padding: 6px 20px 12px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); white-space: pre-line; }
  .footer.error { color: var(--nc-color-system-red); }
  /* The red − and green ⊕ of Contacts' repeating fields: 23 pt discs with a white bar, 12 pt before the fields. */
  .minus { flex: none; display: grid; place-items: center; width: 23px; height: 23px; padding: 0; border: 0; border-radius: 50%; background: var(--nc-color-system-red, #ff3b30); cursor: pointer; }
  .minus span { width: 11px; height: 2px; border-radius: 1px; background: #fff; }
  /* An action row in a form, as iOS draws one: its words in the tint beside the green ⊕. */
  .add { display: flex; align-items: center; gap: 12px; padding: 11px 0; font: var(--nc-font-body); color: var(--nc-tint); }
  .plus { position: relative; width: 20px; height: 20px; margin-inline-start: 2px; border-radius: 50%; background: var(--nc-color-system-green, #34c759); }
  .plus::before, .plus::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 2px; margin: -1px 0 0 -5px; border-radius: 1px; background: #fff; }
  .plus::after { transform: rotate(90deg); }
  .pair { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10.5px 0; }
  /* A long name gives way at its end, as SwiftUI's TextField does ("POSTGRES_PAS…"). */
  .pair-name { flex: none; width: 137px; }
  .pair-name::part(input) { text-overflow: ellipsis; }
  .pair-value { flex: 1; min-width: 0; }
  .port, .mount { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 11px 0; }
  .port-fields, .mount-fields { display: grid; gap: 6px; flex: 1; min-width: 0; }
  .port-line { display: flex; align-items: center; gap: 10px; min-width: 0; }
  /* The prototype's arrow.right, not in the kit's bundled symbols yet: the arrow character, in its place and size. */
  .arrow { flex: none; width: 12px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); text-align: center; }
  .host { flex: none; width: 80px; }
  .container { flex: 1; min-width: 0; }
  .address { min-height: 20px; }
  .protocol { flex: none; box-sizing: border-box; width: 62px; display: inline-flex; align-items: center; gap: 4px; height: 34px; margin-inline-start: -2px; padding: 0 0 0 11px; border: 0; background: none; font: var(--nc-font-body);
    color: var(--nc-tint); cursor: pointer; }
  .read-only { display: flex; justify-content: space-between; align-items: center; font: var(--nc-font-body); color: var(--nc-color-label); }
</style>
