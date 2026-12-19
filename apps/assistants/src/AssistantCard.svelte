<script lang="ts">
  import ProfileHeader from '@neocloud/kit/patterns/ProfileHeader.svelte';
  import GroupedList from '@neocloud/kit/patterns/GroupedList.svelte';
  import { KINDS, chatBlocker, isSecret, secretLabel } from './model.ts';
  import { app } from './store.svelte.ts';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Assistant, CardAction, CardRow } from './types.ts';

  /**
   * An assistant's card, as Contacts shows a person: its picture or monogram and name on the grey header with four
   * quick actions, then its fields as small labels over their values, its secrets, variables and skills, its notes,
   * and the action rows passed in.
   */
  interface Props extends HTMLAttributes<HTMLDivElement> { assistant: Assistant; actions?: CardAction[]; rows?: CardRow[] }
  let { assistant, actions = [], rows = [], ...rest }: Props = $props();

  const kind = $derived(KINDS[assistant.kind] ?? KINDS.remote);
  // A field as the prototype's card draws one: 10 pt above and below its label and value (61 pt with SwiftUI's frames).
  const field = (title: string, value: string | null, id: string, more: Record<string, unknown> = {}) => ({ id, title, value: value || '—', stacked: true, plain: true, pad: 10.5, ...more });
  const secrets = $derived((assistant.env ?? []).filter(isSecret));
  const variables = $derived((assistant.env ?? []).filter(entry => !entry.secret));
  const blocker = $derived(chatBlocker(assistant, app.providers));
  const sections = $derived([
    // Why it can't chat here, first, as the prototype's card says it.
    ...(blocker ? [{ id: 'blocker', rows: [{ id: 'blocker', note: true, symbol: 'exclamationmark.triangle', title: blocker }] }] : []),
    { id: 'kind', rows: [field('kind', kind.title, 'kind', { detail: kind.how })] },
    { id: 'fields', rows: [
      ...(assistant.kind === 'remote' ? [field('address', assistant.endpoint, 'address', { plain: false })] : []),
      ...(assistant.kind === 'container' ? [field('image', assistant.image, 'image'), field('command', assistant.command, 'command', { mono: true })] : []),
      field('work folder', assistant.folder, 'folder', { mono: true }),
    ] },
    // Its environment: each Keychain item it is given, then its plain variables.
    ...(secrets.length ? [{ id: 'secrets', rows: secrets.map(entry => field('secret', secretLabel(entry.secret), 'secret-' + entry.name)) }] : []),
    ...(variables.length ? [{ id: 'env', rows: variables.map(entry => field(entry.name, entry.value || '(empty)', 'env-' + entry.name, { mono: true })) }] : []),
    ...(assistant.skills?.length ? [{ id: 'skills', rows: assistant.skills.map(skill => field('skill', skill, 'skill-' + skill)) }] : []),
    // Notes: 4 pt between the label and the notes, as the prototype's card sets them.
    { id: 'notes', rows: [{ ...field('Notes', assistant.notes || '\u00a0', 'notes'), gap: 4, lineHeight: 22, testid: 'notes' }] },
    ...(rows.length ? [{ id: 'actions', rows: rows.map(row => ({ action: true, ...row })) }] : []),
  ]);
</script>

<div class="card" {...rest}>
  <ProfileHeader backdrop title={assistant.name} image={assistant.picture || undefined} {actions} />
  <GroupedList appearance="insetGrouped" {sections} />
</div>

<style>
  /* The prototype's cards: 20 pt below the header and 20 pt apart (a grouped list's sections are 35). */
  .card { display: grid; padding-bottom: 24px; --nc-m-list-grouped-section-spacing: 20px; }
</style>
