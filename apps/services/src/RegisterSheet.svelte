<script lang="ts">
  import { NCCellAccessory, action, menu } from '@neocloud/kit';
  import { POLICIES, POLICY_TITLES, ready, touched } from './model.ts';
  import { app, cancelRegister, draftProblem, submitRegister } from './store.svelte.ts';
  import { formTextView, switchOn } from './fields.ts';
  import type { Draft, DraftField, Policy } from './types.ts';

  // New Service: a form in a sheet, as Contacts' New Contact and Calendar's New Event: Cancel leading, Add trailing and
  // greyed until the form can be added. Cancel on a touched form asks first, as Contacts does; so does a swipe down.
  const register = $derived(app.register!);
  const draft = $derived(register.draft);
  const problem = $derived(draftProblem(draft));
  const keepsDelay = $derived(app.manager.keeps_delay !== false);
  const red = (field: DraftField) => (problem?.[0] === field ? 'systemRed' : undefined);
  /** The problem under the group of the field it is about, in one sentence. */
  const problemIn = (...fields: DraftField[]) => (problem && fields.includes(problem[0]) ? problem[1] : '');

  type Field = HTMLElement & { text?: string };
  /** A field's text: written into it only while it isn't being edited, so typing isn't reset under the person. */
  const edits = (key: keyof Draft, multiline = false) => (field: Field) => {
    if (multiline) formTextView(field);
    const value = String(draft[key] ?? '');
    if (!field.matches(':focus-within') && field.text !== value) field.text = value;
    const changed = () => { (register.draft[key] as string) = field.text ?? ''; };
    const event = multiline ? 'input' : 'editingChanged';
    field.addEventListener(event, changed);
    return () => field.removeEventListener(event, changed);
  };
  const restartMenu = (policy: Policy) => (row: HTMLElement & { accessories?: unknown }) => {
    row.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: POLICIES.map(choice =>
      action({ title: POLICY_TITLES[choice], identifier: choice, state: choice === policy ? 'on' : 'off',
        handler: () => { register.draft.restart = choice; } })) }))];
  };
</script>

{#snippet area(key: 'arguments' | 'description' | 'environment', placeholder: string, label: string, rows: number)}
  <nc-row selectable="false">
    <span class="area" style:--rows={rows}>
      {#if !draft[key]}<span class="placeholder" aria-hidden="true">{placeholder}</span>{/if}
      <nc-text-view scroll-enabled="false" font="body" accessibility-label={label} text-color={red(key)}
        autocapitalization-type={key === 'description' ? 'sentences' : 'none'} autocorrection-type={key === 'description' ? undefined : 'no'}
        data-testid={'field-' + key} {@attach edits(key, true)}></nc-text-view>
    </span>
  </nc-row>
{/snippet}

{#snippet field(key: 'name' | 'program' | 'workingDirectory', placeholder: string)}
  <nc-row selectable="false">
    <nc-text-field class="fill" border-style="none" {placeholder} accessibility-label={placeholder} text-color={red(key)}
      autocapitalization-type="none" autocorrection-type="no" spell-checking-type="no" data-testid={'field-' + key} {@attach edits(key)}></nc-text-field>
  </nc-row>
{/snippet}

<nc-sheet presented={!register.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="register"
  is-modal-in-presentation={touched(draft) || undefined} ondidAttemptToDismiss={cancelRegister} ondidDismiss={() => (app.register = null)}>
  <nc-stack>
    <nc-screen title="New Service" data-screen="register">
      <nc-bar-item system-item="cancel" placement="leading" data-testid="register-cancel" onclick={cancelRegister}></nc-bar-item>
      <nc-bar-item title="Add" prominent data-testid="register-add" disabled={(!ready(draft) || !!problem) || undefined}
        onclick={submitRegister}></nc-bar-item>
      <nc-list>
        <nc-section>
          {@render field('name', 'Name')}
          {@render field('program', 'Program, like /usr/local/bin/sync')}
          {#if problemIn('name', 'program')}<p slot="footer" class="problem" role="alert">{problemIn('name', 'program')}</p>{/if}
        </nc-section>
        <nc-section>
          {@render area('arguments', 'Arguments, one per line', 'Arguments, one per line', 2)}
          {@render area('description', 'Description', 'Description', 1)}
          {#if problemIn('arguments', 'description')}<p slot="footer" class="problem" role="alert">{problemIn('arguments', 'description')}</p>{/if}
        </nc-section>
        <nc-section>
          {@render field('workingDirectory', 'Working Directory')}
          {@render area('environment', 'Environment, NAME=value, one per line', 'Environment, NAME=value, one per line', 2)}
          {#if problemIn('workingDirectory', 'environment')}<p slot="footer" class="problem" role="alert">{problemIn('workingDirectory', 'environment')}</p>{/if}
        </nc-section>
        <nc-section>
          <nc-row text="Start Automatically" accessory="switch" {@attach switchOn(draft.startsAutomatically)} data-testid="field-start-automatically"
            onchange={(event: CustomEvent<{ on: boolean }>) => (register.draft.startsAutomatically = event.detail.on)}></nc-row>
          {#key draft.restart}
            <nc-row text="Restart" value={POLICY_TITLES[draft.restart]} aria-label={`Restart, ${POLICY_TITLES[draft.restart]}`}
              data-testid="field-restart" {@attach restartMenu(draft.restart)}></nc-row>
          {/key}
          {#if keepsDelay}
            <nc-row selectable="false">
              <span class="delay">
                <span class="label">Restart Delay</span>
                <nc-text-field border-style="none" placeholder="0" accessibility-label="Restart Delay" keyboard-type="numberPad"
                  text-alignment="right" text-color={red('delay')} data-testid="field-delay" {@attach edits('delay')}></nc-text-field>
                <span class="unit" aria-label="Restart Delay, seconds">seconds</span>
              </span>
            </nc-row>
          {:else}
            <nc-row text="Restart Delay" value="Not Supported" selectable="false"></nc-row>
          {/if}
          {#if problemIn('delay')}<p slot="footer" class="problem" role="alert">{problemIn('delay')}</p>{/if}
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

<style>
  .fill { width: 100%; }
  .area { position: relative; display: block; width: 100%; padding: 11px 0; }
  .area nc-text-view::part(text) { min-height: calc(var(--rows) * 20px + 2px); }
  /* SwiftUI's vertical field: one line 22 pt, each more 20 (measured: 42 pt for two). */
  .area nc-text-view { display: block; width: 100%; }
  /* The kit's text view starts two rows tall (a textarea's default): it grows from one line, as SwiftUI's field does. */
  .area nc-text-view::part(text) { field-sizing: content; }
  .placeholder { position: absolute; top: 11px; left: 0; line-height: 22px; font: var(--nc-font-body); color: var(--nc-color-tertiary-label); pointer-events: none; }
  .delay { display: grid; grid-template-columns: 1fr 80px auto; align-items: center; column-gap: 4px; width: 100%; padding: 11px 0; }
  .label { font: var(--nc-font-body); color: var(--nc-color-label); }
  .unit { font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
  .problem { margin: 0; padding: 6px 20px 11px; font: var(--nc-font-footnote); color: var(--nc-color-system-red); }
</style>
