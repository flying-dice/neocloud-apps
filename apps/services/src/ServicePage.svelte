<script lang="ts">
  import { NCCellAccessory, action, menu } from '@neocloud/kit';
  import StateTile from './StateTile.svelte';
  import { formTextView, switchOn } from './fields.ts';
  import { POLICIES, POLICY_TITLES, UNSET, WAITING, WORK, isUp, word } from './model.ts';
  import { act, app, changes, setDescription, setRestart, setStartsAutomatically } from './store.svelte.ts';
  import type { Policy, Service } from './types.ts';

  // The open service, as a Settings page: its state and what can be done to it (blue action rows, as Contacts' card and
  // Settings' network page), its settings (a switch, a pop-up choice and a text field, as Calendar's event form), what it
  // runs (read-only values, label over value as Contacts' card), and Unregister in red at the end.
  let { service }: { service: Service } = $props();

  const work = $derived(app.work[service.label]);
  const editable = $derived(changes());
  const idle = $derived(!work && editable);
  const definition = $derived(app.definitions[service.label]);
  const detail = $derived(work ? WAITING : service.detail || 'No detail from the service manager');
  const stateWord = $derived(work ? WORK[work] : word(service.state));
  const up = $derived(isUp(service.state));

  /** A pop-up choice that marks the current one, as Calendar's Repeat (the kit's pop-up menu accessory). */
  // Kept while disabled too, so the value keeps its place: a disabled row doesn't open it.
  const restartMenu = (policy: Policy) => (row: HTMLElement & { accessories?: unknown }) => {
    row.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: POLICIES.map(choice =>
      action({ title: POLICY_TITLES[choice], identifier: choice, state: choice === policy ? 'on' : 'off',
        handler: () => void setRestart(service.label, choice) })) }))];
  };

  // The description is edited in place: Return or leaving the field saves; Escape puts back the saved text. What the
  // machine has is written into the field only while it isn't being edited.
  // svelte-ignore state_referenced_locally
  let blank = $state(!service.description);
  const describe = (field: HTMLElement & { text?: string; resignFirstResponder?: () => boolean }) => {
    formTextView(field);
    const saved = service.description ?? '';
    if (!field.matches(':focus-within') && field.text !== saved) field.text = saved;
    blank = !field.text;
    const typed = () => { blank = !field.text; };
    const save = () => { const text = field.text ?? ''; if (text !== (service.description ?? '')) void setDescription(service.label, text); };
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { field.text = service.description ?? ''; field.resignFirstResponder?.(); }
      else if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); field.resignFirstResponder?.(); }
    };
    field.addEventListener('focusout', save);
    field.addEventListener('keydown', keys);
    field.addEventListener('input', typed);
    return () => { field.removeEventListener('focusout', save); field.removeEventListener('keydown', keys); field.removeEventListener('input', typed); };
  };

  const values = $derived(definition ? [
    { label: 'Program', text: definition.program },
    // One per line: an argument may hold spaces.
    { label: 'Arguments', text: definition.arguments ? (definition.arguments.length ? definition.arguments.join('\n') : 'None') : null },
    { label: 'Working Directory', text: definition.workingDirectory },
    { label: 'Environment', text: definition.environment ? (definition.environment.length ? definition.environment.join('\n') : 'None') : null },
    { label: 'Runs As', text: definition.runsAs },
    { label: 'Defined In', text: definition.definedIn },
  ] : []);
</script>

<nc-list>
  <nc-section footer={editable ? undefined : 'This machine’s service manager only reports services: starting, stopping and changing them isn’t available here.'}>
    <nc-row selectable="false" aria-label={`${stateWord}, ${detail}`} data-testid="state">
      <span class="state">
        <StateTile state={service.state} busy={!!work} />
        <span class="words"><span class="word">{stateWord}</span><span class="detail">{detail}</span></span>
      </span>
    </nc-row>
    {#if editable}
      <!-- Stop for a service that is up, Start for any other; Restart always. -->
      <nc-row text={up ? 'Stop Service' : 'Start Service'} action disabled={!idle || undefined} data-testid={up ? 'stop-service' : 'start-service'}
        onselect={() => act(up ? 'stopping' : 'starting', service.label)}></nc-row>
      <nc-row text="Restart Service" action disabled={!idle || undefined} data-testid="restart-service"
        onselect={() => act('restarting', service.label)}></nc-row>
    {/if}
  </nc-section>

  <nc-section header="Settings">
    {#if typeof service.startsAutomatically === 'boolean'}
      <nc-row class="setting" class:dimmed={!idle} text="Start Automatically" accessory="switch" {@attach switchOn(service.startsAutomatically)} disabled={!idle || undefined}
        data-testid="start-automatically" onchange={(event: CustomEvent<{ on: boolean }>) => setStartsAutomatically(service.label, event.detail.on)}></nc-row>
    {:else}
      <nc-row text="Start Automatically" value={UNSET[service.startsAutomatically]} selectable="false"
        aria-label={`Start Automatically, ${UNSET[service.startsAutomatically]}`}></nc-row>
    {/if}
    {#if definition && definition.restart !== 'notAvailable' && definition.restart !== 'notSupported'}
      {@const policy = definition.restart}
      {#key `${policy}-${idle}`}
        <nc-row class="setting" class:dimmed={!idle} text="Restart" value={POLICY_TITLES[policy]} aria-label={`Restart, ${POLICY_TITLES[policy]}`} disabled={!idle || undefined}
          data-testid="restart-policy" {@attach restartMenu(policy)}></nc-row>
      {/key}
    {:else}
      {@const unset = definition?.restart === 'notSupported' ? UNSET.notSupported : UNSET.notAvailable}
      <nc-row text="Restart" value={definition ? unset : ''} selectable="false" aria-label={`Restart, ${unset}`}></nc-row>
    {/if}
    <!-- Out of reach while the service is busy or the manager only reports, its text left at full colour: read-only,
         not unavailable, as the prototype's disabled field (the kit's text view has no disabled state of its own). -->
    <nc-row selectable="false" disabled={(!idle && service.description !== null) || undefined}>
      <span class="stacked">
        <span class="caption">Description</span>
        {#if service.description === null}
          <span class="unset">Not Available</span>
        {:else}
          <span class="field">
            {#if blank}<span class="placeholder" aria-hidden="true">None</span>{/if}
            <nc-text-view scroll-enabled="false" font="body" accessibility-label="Description" inert={!idle || undefined}
              data-testid="description" {@attach describe}></nc-text-view>
          </span>
        {/if}
      </span>
    </nc-row>
  </nc-section>

  {#if definition}
    <!-- What it runs, read-only: label over value, as Contacts' card. -->
    <nc-section header="Definition" footer="Only the environment’s variable names are shown: their values can hold passwords and keys.">
      {#each values as value (value.label)}
        <nc-row selectable="false" aria-label={`${value.label}, ${value.text ?? 'Not Available'}`}>
          <span class="stacked value">
            <span class="caption">{value.label}</span>
            <span class:unset={value.text === null}>{value.text ?? 'Not Available'}</span>
          </span>
        </nc-row>
      {/each}
    </nc-section>
  {/if}

  {#if editable}
    <nc-section>
      <nc-row text="Unregister Service" action destructive disabled={!idle || undefined} data-testid="unregister-service"
        onselect={() => (app.confirm = 'unregister')}></nc-row>
    </nc-section>
  {/if}
</nc-list>

<style>
  /* A setting that can't be changed now dims only its control, as SwiftUI's Form does (the prototype, measured: the
     switch at half opacity, the pop-up's value and ⌃⌄ in tertiary grey, the titles at full colour). The shell's disabled
     row greys its title as well, so here its title keeps the label colour and the pop-up's grey drops a step. */
  nc-list { --services-dimmed-control: var(--nc-color-tertiary-label); }
  nc-row.setting.dimmed { --nc-color-tertiary-label: var(--nc-color-label); --nc-color-secondary-label: var(--services-dimmed-control); }
  .state { display: flex; align-items: center; gap: 12px; padding: 11px 0; }
  .words { display: grid; gap: 2px; }
  .word { font: var(--nc-font-headline); color: var(--nc-color-label); }
  .detail { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  /* A label in grey over its value, 2 pt apart (the prototype's VStack). */
  .stacked { display: grid; gap: 2px; width: 100%; padding: 13px 0; }
  .caption { font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .value span:last-child { font: var(--nc-font-body); color: var(--nc-color-label); white-space: pre-line; overflow-wrap: anywhere; }
  /* Lines 22 pt apart with no leading above the first or below the last, as TextKit sets a value of several lines. */
  .value span:last-child { line-height: 22px; margin-block: -1px; }
  .unset { font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
  .value span.unset { color: var(--nc-color-secondary-label); }
  .field { position: relative; display: block; }
  .field nc-text-view { display: block; width: 100%; min-height: 22px; }
  /* The kit's text view starts two rows tall (a textarea's default): it grows from one line, as SwiftUI's field does. */
  .field nc-text-view::part(text) { field-sizing: content; }
  .placeholder { position: absolute; inset: 0 auto auto 0; font: var(--nc-font-body); color: var(--nc-color-tertiary-label); pointer-events: none; }
</style>
