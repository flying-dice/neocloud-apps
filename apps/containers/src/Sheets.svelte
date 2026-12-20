<script lang="ts">
  import { NCCellAccessory, NCFont, action, menu } from '@neocloud/kit';
  import ContainerSheet from './ContainerSheet.svelte';
  import { edits, sections, testid } from './fields.ts';
  import {
    ADDRESS_RULE, NAME_RULE, gatewayInside, referenceRule, validAddress, validName, validReference, validSubnet,
  } from './model.ts';
  import { app, closeSheet, connect, createNetwork, createVolume, pull, saveRecipe } from './store.svelte.ts';
  import type { Pair } from './types.ts';

  // The sheets that make a thing, each as Files' Connect to Server: Cancel, the title and the confirming action in the
  // bar, unavailable until what's typed will do; one row per setting, its label inline; a problem is one red sentence
  // under its group, and only the setting at fault turns red (story 011).
  const sheet = $derived(app.sheet);
  const MONO = NCFont.preferredFont('body').withDesign('monospaced');
  const labelsOf = (pairs: Pair[]) => Object.fromEntries(pairs.filter(p => p.name).map(p => [p.name, p.value]));
  const popUp = (options: string[], current: string, onchange: (value: string) => void) => (cell: HTMLElement & { accessories?: unknown }) => {
    cell.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: options.map(option =>
      action({ title: option, identifier: option, state: option === current ? 'on' : 'off', handler: () => onchange(option) })) }))];
  };

  // Pull Image (story 012): a reference, checked before anything starts.
  const pullInvalid = $derived(sheet?.kind === 'pull' && !!sheet.reference && !validReference(sheet.reference));
  // New Volume (story 015).
  const volumeInvalid = $derived(sheet?.kind === 'volume' && !!sheet.name && !validName(sheet.name));
  // New Network (story 016): only the setting at fault is marked; the gateway is judged only against a valid subnet.
  const badName = $derived(sheet?.kind === 'network' && !!sheet.name && !validName(sheet.name));
  const badSubnet = $derived(sheet?.kind === 'network' && !!sheet.subnet && !validSubnet(sheet.subnet));
  const badGateway = $derived(sheet?.kind === 'network' && !!sheet.gateway && !badSubnet && (!sheet.subnet || !gatewayInside(sheet.gateway, sheet.subnet)));
  // A recipe (story 014): an image name no other recipe builds, and a Dockerfile.
  const recipeProblem = $derived(sheet?.kind !== 'recipe' || !sheet.name ? null
    : !validReference(sheet.name) ? referenceRule(sheet.name, 'an image name')
    : app.recipes.some(r => r.name === sheet.name && r.id !== sheet.id) ? `Another recipe already builds “${sheet.name}”.` : null);
  const recipeChanged = $derived(sheet?.kind === 'recipe' && (sheet.name !== sheet.original.name || sheet.dockerfile !== sheet.original.dockerfile));
  const connectInvalid = $derived(sheet?.kind === 'connect' && !validAddress(sheet.address));

  function cancelRecipe() { if (recipeChanged) app.alert = { kind: 'discard' }; else closeSheet(); }
</script>

{#snippet inline(label: string, value: string, placeholder: string, invalid: boolean, oninput: (value: string) => void, options: { id?: string; autofocus?: boolean; trailing?: boolean; keyboard?: string } = {})}
  <!-- As Files' Connect to Server: the label inline, the field filling the rest of the row. -->
  <nc-row selectable="false">
    <label class="inline"><span>{label}</span>
      <nc-text-field border-style="none" {placeholder} accessibility-label={label} autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no"
        keyboard-type={options.keyboard} text-alignment={options.trailing ? 'right' : undefined} text-color={invalid ? 'systemRed' : undefined}
        autofocus={options.autofocus || undefined} {@attach testid(options.id)} {@attach edits(oninput, value)}></nc-text-field></label>
  </nc-row>
{/snippet}

{#snippet labels(pairs: Pair[], onchange: (pairs: Pair[]) => void)}
  <nc-section header="Labels">
    {#each pairs as pair, index (index)}
      <nc-row selectable="false">
        <span class="pair">
          <button type="button" class="minus" aria-label="Remove label" onclick={() => onchange(pairs.filter((_, i) => i !== index))}><span aria-hidden="true"></span></button>
          <nc-text-field border-style="none" placeholder="name" accessibility-label="Label name" font={MONO} autocapitalization-type="none"
            {@attach edits(v => { pairs[index].name = v; onchange(pairs); }, pair.name)}></nc-text-field>
          <nc-text-field border-style="none" placeholder="value" accessibility-label="Label value" font={MONO} autocapitalization-type="none"
            {@attach edits(v => { pairs[index].value = v; onchange(pairs); }, pair.value)}></nc-text-field>
        </span>
      </nc-row>
    {/each}
    <nc-row aria-label="add label" onselect={() => onchange([...pairs, { name: '', value: '' }])}>
      <span class="add"><span class="plus" aria-hidden="true"></span><span>add label</span></span>
    </nc-row>
  </nc-section>
{/snippet}

{#snippet frame(title: string, confirm: string, enabled: boolean, onconfirm: () => void, oncancel: () => void, body: import('svelte').Snippet, modal = false)}
  <nc-sheet presented={!sheet?.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="sheet"
    {@attach sections(String(pullInvalid || volumeInvalid || badName || badSubnet || badGateway) + (recipeProblem ?? ''))}
    is-modal-in-presentation={modal || undefined} ondidAttemptToDismiss={oncancel} ondidDismiss={() => (app.sheet = null)}>
    <nc-stack>
      <nc-screen {title}>
        <nc-bar-item system-item="cancel" placement="leading" data-testid="cancel" onclick={oncancel}></nc-bar-item>
        <nc-bar-item title={confirm} prominent data-testid="confirm" disabled={!enabled || undefined} onclick={() => { if (enabled) onconfirm(); }}></nc-bar-item>
        <nc-list>{@render body()}</nc-list>
      </nc-screen>
    </nc-stack>
  </nc-sheet>
{/snippet}

{#if sheet?.kind === 'container'}
  <ContainerSheet />
{:else if sheet?.kind === 'pull'}
  {#snippet pullBody()}
    <nc-section>
      {@render inline('Image', sheet.reference, 'postgres:17', pullInvalid, v => { sheet.reference = v; }, { id: 'image', autofocus: true })}
      <div slot="footer" class="footer" class:error={pullInvalid}>{pullInvalid ? referenceRule(sheet.reference)
        : 'From Docker Hub, unless the reference names another registry. Without a tag, Docker pulls “latest”.'}</div>
    </nc-section>
  {/snippet}
  {@render frame('Pull Image', 'Pull', !!sheet.reference && !pullInvalid && !app.pulls.some(p => p.reference === sheet.reference),
    () => { pull(sheet.reference); closeSheet(); }, closeSheet, pullBody)}
{:else if sheet?.kind === 'volume'}
  {#snippet volumeBody()}
    <nc-section>
      {@render inline('Name', sheet.name, 'Docker makes one up', volumeInvalid, v => { sheet.name = v; }, { id: 'name', autofocus: true })}
      {#if volumeInvalid}<div slot="footer" class="footer error">{NAME_RULE}</div>{/if}
    </nc-section>
    <nc-section>
      <nc-row text="Driver" value={sheet.driver} aria-label={`Driver, ${sheet.driver}`} {@attach popUp(['local'], sheet.driver, v => { sheet.driver = v; })}></nc-row>
    </nc-section>
    {@render labels(sheet.labels, pairs => { sheet.labels = pairs; })}
  {/snippet}
  {@render frame('New Volume', 'Create', !volumeInvalid, () => createVolume({ name: sheet.name, driver: sheet.driver, labels: labelsOf(sheet.labels) }), closeSheet, volumeBody)}
{:else if sheet?.kind === 'network'}
  {#snippet networkBody()}
    <nc-section>
      {@render inline('Name', sheet.name, 'backend', badName, v => { sheet.name = v; }, { id: 'name', autofocus: !sheet.subnet && !sheet.gateway })}
      {#if badName}<div slot="footer" class="footer error">{NAME_RULE}</div>{/if}
    </nc-section>
    <nc-section>
      <nc-row text="Driver" value={sheet.driver} aria-label={`Driver, ${sheet.driver}`}
        {@attach popUp(['bridge', 'overlay', 'macvlan'], sheet.driver, v => { sheet.driver = v; })}></nc-row>
    </nc-section>
    <nc-section header="Addresses">
      {@render inline('Subnet', sheet.subnet, '10.20.0.0/16', badSubnet, v => { sheet.subnet = v; }, { id: 'subnet', trailing: true })}
      {@render inline('Gateway', sheet.gateway, '10.20.0.1', badGateway, v => { sheet.gateway = v; }, { id: 'gateway', trailing: true })}
      <div slot="footer" class="footer" class:error={badSubnet || badGateway}>{badSubnet ? 'A subnet looks like 10.20.0.0/16.'
        : badGateway ? (sheet.subnet ? `The gateway must lie inside ${sheet.subnet}.` : 'A gateway needs a subnet.') : 'Leave both empty and Docker chooses.'}</div>
    </nc-section>
    <nc-section footer="An internal network has no way out to other networks. Any container can join an attachable one.">
      <nc-row text="Internal" accessory="switch" on={sheet.internal || undefined} onchange={(event: CustomEvent<{ on: boolean }>) => { sheet.internal = event.detail.on; }}></nc-row>
      <nc-row text="Attachable" accessory="switch" on={sheet.attachable || undefined} onchange={(event: CustomEvent<{ on: boolean }>) => { sheet.attachable = event.detail.on; }}></nc-row>
    </nc-section>
    {@render labels(sheet.labels, pairs => { sheet.labels = pairs; })}
  {/snippet}
  {@render frame('New Network', 'Create', !!sheet.name && !badName && !badSubnet && !badGateway,
    () => createNetwork({ name: sheet.name, driver: sheet.driver, subnet: sheet.subnet || undefined, gateway: sheet.gateway || undefined,
      internal: sheet.internal, attachable: sheet.attachable, labels: labelsOf(sheet.labels) }), closeSheet, networkBody)}
{:else if sheet?.kind === 'recipe'}
  {#snippet recipeBody()}
    <nc-section header="Image Name">
      <nc-row selectable="false">
        <nc-text-field class="fill" border-style="none" placeholder="my-app:latest" accessibility-label="Image name" autocapitalization-type="none" autocorrection-type="no"
          text-color={recipeProblem ? 'systemRed' : undefined} {@attach testid('image-name')} {@attach edits(v => { sheet.name = v; }, sheet.name)}></nc-text-field>
      </nc-row>
      {#if recipeProblem}<div slot="footer" class="footer error">{recipeProblem}</div>{/if}
    </nc-section>
    <nc-section header="Dockerfile">
      <nc-row selectable="false">
        <nc-text-view class="dockerfile" editable accessibility-label="Dockerfile" font={NCFont.preferredFont('footnote').withDesign('monospaced')}
          autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no" {@attach testid('dockerfile')} {@attach edits(v => { sheet.dockerfile = v; }, sheet.dockerfile)}></nc-text-view>
      </nc-row>
    </nc-section>
  {/snippet}
  {@render frame(sheet.id ? 'Edit Recipe' : 'New Recipe', sheet.id ? 'Save' : 'Add',
    !!sheet.name && !!sheet.dockerfile.trim() && !recipeProblem && recipeChanged, saveRecipe, cancelRecipe, recipeBody, recipeChanged)}
{:else if sheet?.kind === 'connect'}
  {#snippet connectBody()}
    <nc-section>
      {@render inline('Address', sheet.address, 'unix:///var/run/docker.sock', connectInvalid, v => { sheet.address = v; }, { id: 'address', autofocus: true, keyboard: 'URL' })}
      <div slot="footer" class="footer" class:error={connectInvalid}>{connectInvalid ? ADDRESS_RULE
        : 'A unix://, tcp:// or ssh:// address. Leave it empty for this node’s Docker. Containers remembers it.'}</div>
    </nc-section>
  {/snippet}
  {@render frame('Connect to Docker', 'Connect', !connectInvalid, () => connect(sheet.address), closeSheet, connectBody)}
{/if}

<style>
  .inline { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; font: var(--nc-font-body); color: var(--nc-color-label); }
  .inline span { flex: none; }
  .inline nc-text-field { flex: 1; min-width: 0; }
  .fill { width: 100%; min-height: 44px; }
  .dockerfile { display: block; width: 100%; height: 234px; margin: 4px 0; }
  .footer { padding: 6px 20px 12px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .footer.error { color: var(--nc-color-system-red); }
  .pair { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10.5px 0; }
  .pair nc-text-field { flex: 1; min-width: 0; }
  .minus { flex: none; display: grid; place-items: center; width: 23px; height: 23px; padding: 0; border: 0; border-radius: 50%; background: var(--nc-color-system-red, #ff3b30); cursor: pointer; }
  .minus span { width: 11px; height: 2px; border-radius: 1px; background: #fff; }
  /* An action row in a form, as iOS draws one: its words in the tint beside the green ⊕. */
  .add { display: flex; align-items: center; gap: 12px; padding: 11px 0; font: var(--nc-font-body); color: var(--nc-tint); }
  .plus { position: relative; width: 20px; height: 20px; margin-inline-start: 2px; border-radius: 50%; background: var(--nc-color-system-green, #34c759); }
  .plus::before, .plus::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 2px; margin: -1px 0 0 -5px; border-radius: 1px; background: #fff; }
  .plus::after { transform: rotate(90deg); }
</style>
