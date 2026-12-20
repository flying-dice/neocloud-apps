<script lang="ts">
  import { NCCellAccessory, action, menu } from '@neocloud/kit';
  import { app, issueById, updateIssue, move } from './store.svelte.ts';
  import { LIMITS, PRIORITIES, STATUSES, TYPES, capped, updated } from './model.ts';
  import ItemBar from './ItemBar.svelte';
  import type { Issue } from './types.ts';

  // An issue's details as a form, as a reminder's details are: its title, then its status, type and priority (each a
  // pop-up choice, kept as soon as it is chosen), its description, when it last changed, and Delete Issue last, as
  // Contacts ends a card with Delete Contact. The key is the bar's title. The title and description are kept when the
  // person leaves the field (a blank title goes back).
  let { id, screen }: { id: number; screen: string } = $props();
  const issue = $derived(issueById(id));

  let title = $state('');
  let description = $state('');
  let editing: 'title' | 'description' | null = $state(null);
  // The fields follow the issue (an agent's change included) except while the person is typing in them.
  $effect(() => { if (issue && editing !== 'title') title = issue.title; });
  $effect(() => { if (issue && editing !== 'description') description = issue.description; });

  const keep = (field: 'title' | 'description') => {
    editing = null;
    if (field === 'title') { updateIssue(id, { title }); if (!title.trim() && issue) title = issue.title; }
    else updateIssue(id, { description });
  };

  // Leaving the issue while typing keeps what was typed.
  $effect(() => () => { if (editing) keep(editing); });

  /** A field of the issue, kept as soon as it is chosen: the value with ⌃⌄, a menu of the choices on a tap. */
  const choice = <K extends 'status' | 'type' | 'priority'>(field: K, options: { id: Issue[K]; title: string }[], value: Issue[K]) => (row: HTMLElement & { accessories?: unknown; updateComplete?: Promise<unknown> }) => {
    const set = () => { row.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: options.map(option =>
      action({ title: option.title, state: option.id === value ? 'on' : 'off',
        handler: () => (field === 'status' ? move(id, option.id as Issue['status']) : updateIssue(id, { [field]: option.id }, `Couldn’t Change ${issue?.key ?? 'the Issue'}`)) })) }))]; };
    (row.updateComplete ?? Promise.resolve()).then(set);
  };
  const titleOf = (options: { id: string; title: string }[], value: string) => options.find(option => option.id === value)?.title ?? value;

  /** A text area that grows with what it holds, as a SwiftUI TextField(axis: .vertical) does. */
  function grows(area: HTMLTextAreaElement) {
    const fit = () => { area.style.height = 'auto'; area.style.height = area.scrollHeight + 'px'; };
    $effect(() => { void title; void description; fit(); });
    area.addEventListener('input', fit);
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    return () => { area.removeEventListener('input', fit); observer.disconnect(); };
  }
</script>

{#if issue}
  <nc-screen title={issue.key} data-screen={screen} data-testid="issue">
    <ItemBar />
    <nc-list>
      <nc-section>
        <nc-row aria-label="Title">
          <textarea class="field title" rows="1" placeholder="Title" aria-label="Title" data-testid="issue-title" value={title} {@attach grows}
            onfocus={() => (editing = 'title')} onblur={() => keep('title')}
            oninput={(event) => { title = capped(event.currentTarget.value.replace(/\n/g, ''), LIMITS.issueTitle); event.currentTarget.value = title; }}
            onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }}></textarea>
        </nc-row>
      </nc-section>
      <nc-section>
        <nc-row text="Status" value={titleOf(STATUSES, issue.status)} aria-label={`Status, ${titleOf(STATUSES, issue.status)}`} data-testid="issue-status"
          {@attach choice('status', STATUSES, issue.status)}></nc-row>
        <nc-row text="Type" value={titleOf(TYPES, issue.type)} aria-label={`Type, ${titleOf(TYPES, issue.type)}`} data-testid="issue-type"
          {@attach choice('type', TYPES, issue.type)}></nc-row>
        <nc-row text="Priority" value={titleOf(PRIORITIES, issue.priority)} aria-label={`Priority, ${titleOf(PRIORITIES, issue.priority)}`} data-testid="issue-priority"
          {@attach choice('priority', PRIORITIES, issue.priority)}></nc-row>
      </nc-section>
      <nc-section header="Description" footer={updated(issue.updated)}>
        <nc-row aria-label="Description">
          <textarea class="field description" rows="4" placeholder="Add a description" aria-label="Description" data-testid="issue-description"
            value={description} {@attach grows}
            onfocus={() => (editing = 'description')} onblur={() => keep('description')}
            oninput={(event) => { description = capped(event.currentTarget.value, LIMITS.issueDesc); event.currentTarget.value = description; }}></textarea>
        </nc-row>
      </nc-section>
      <nc-section>
        <!-- The question points at the button that asked it, as Contacts' Delete Contact. -->
        <nc-row text="Delete Issue" action destructive data-testid="delete-issue" onselect={() => (app.alert = { kind: 'delete-issue', id })}></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
{/if}

<style>
  /* A form's text field: the row's own type and inset, no box of its own. */
  .field { display: block; width: 100%; box-sizing: border-box; margin: 0; padding: 11px 0; border: 0; outline: none; resize: none; overflow: hidden;
    background: transparent; color: var(--nc-color-label); font: var(--nc-font-body); line-height: 22px; }
  .field::placeholder { color: var(--nc-color-placeholder-text, var(--nc-color-tertiary-label)); }
  .title { font-weight: 600; }
  .description { min-height: calc(4 * 22px + 22px); }
</style>
