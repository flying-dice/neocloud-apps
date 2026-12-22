<script lang="ts">
  import ProfileHeader from './ProfileHeader.svelte';
  import { KINDS, chatBlocker, isSecret, secretLabel } from './model.ts';
  import { app } from './store.svelte.ts';
  import type { Assistant, CardAction, CardRow } from './types.ts';

  /**
   * An assistant's card, as Contacts shows a person: its picture or monogram and name on the grey header with four
   * quick actions, then its fields as small labels over their values, its secrets, variables and skills, its notes,
   * and the action rows passed in.
   */
  let { assistant, actions = [], rows = [] }: { assistant: Assistant; actions?: CardAction[]; rows?: CardRow[] } = $props();

  interface Field { id: string; label: string; value: string; tinted?: boolean; mono?: boolean; detail?: string; notes?: boolean }
  const field = (id: string, label: string, value: string | null, more: Partial<Field> = {}): Field => ({ id, label, value: value || '—', ...more });
  const kind = $derived(KINDS[assistant.kind] ?? KINDS.remote);
  const secrets = $derived((assistant.env ?? []).filter(isSecret));
  const variables = $derived((assistant.env ?? []).filter(entry => !entry.secret));
  const blocker = $derived(chatBlocker(assistant, app.providers));
  const sections: Field[][] = $derived([
    [field('kind', 'kind', kind.title, { detail: kind.how })],
    [
      ...(assistant.kind === 'remote' ? [field('address', 'address', assistant.endpoint, { tinted: true })] : []),
      ...(assistant.kind === 'container' ? [field('image', 'image', assistant.image)] : []),
      ...(assistant.kind === 'container' || assistant.kind === 'program' ? [field('command', 'command', assistant.command, { mono: true })] : []),
      field('folder', 'work folder', assistant.folder, { mono: true }),
    ],
    // Its environment: each Keychain item it is given, then its plain variables, then its skills.
    secrets.map(entry => field('secret-' + entry.name, 'secret', secretLabel(entry.secret))),
    variables.map(entry => field('env-' + entry.name, entry.name, entry.value || '(empty)', { mono: true })),
    (assistant.skills ?? []).map(skill => field('skill-' + skill, 'skill', skill)),
    [field('notes', 'Notes', assistant.notes || '\u00a0', { notes: true })],
  ].filter(section => section.length));
</script>

<div class="card">
  <ProfileHeader backdrop title={assistant.name} image={assistant.picture || undefined} {actions} />
  <nc-list>
    {#if blocker}
      <!-- Why it can't chat here, first, as the prototype's card says it. -->
      <nc-section>
        <nc-row selectable="false"><span class="note"><nc-image-view image="exclamationmark.triangle" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view><span>{blocker}</span></span></nc-row>
      </nc-section>
    {/if}
    {#each sections as section, index (index)}
      <nc-section>
        {#each section as row (row.id)}
          <nc-row selectable="false" aria-label={`${row.label}, ${row.value}`} data-testid={row.notes ? 'notes' : undefined}>
            <span class="field" class:notes={row.notes}><span class="label">{row.label}</span><span class="value" class:tinted={row.tinted} class:mono={row.mono}>{row.value}</span>{#if row.detail}<span class="detail">{row.detail}</span>{/if}</span>
          </nc-row>
        {/each}
      </nc-section>
    {/each}
    {#if rows.length}
      <nc-section>
        {#each rows as row (row.id)}
          <nc-row text={row.title} action disabled={row.disabled || undefined} data-testid={row.testid} onselect={() => { if (!row.disabled) row.onselect(); }}></nc-row>
        {/each}
      </nc-section>
    {/if}
  </nc-list>
</div>

<style>
  /* The prototype's cards: 20 pt below the header and 20 pt apart (a grouped list's sections are 35). */
  .card { display: grid; padding-bottom: 24px; --nc-m-list-grouped-section-spacing: 20px; }
  /* A field as the prototype's card draws one: its label over its value, about 10 pt above and below (60.67 pt rows,
     measured on the prototype's card); notes 4 pt under their label, on 22 pt lines. */
  .field { display: grid; gap: 2px; padding: 10.17px 0; }
  .field.notes { row-gap: 4px; }
  .label { font: var(--nc-font-subheadline); color: var(--nc-color-label); }
  .value { font: var(--nc-font-body); color: var(--nc-color-label); overflow-wrap: anywhere; }
  .notes .value { line-height: 22px; }
  .value.tinted { color: var(--nc-tint); }
  .value.mono { font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
  .detail { margin-top: 2px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .note { display: flex; align-items: center; gap: 8px; padding: 11px 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
</style>
