<script lang="ts">
  import * as rules from './rules.ts';
  import { app, closeSheet, newNote, noteTitled, open, openNotebook, titleProblem } from './store.svelte.ts';
  import type { Sheet } from './types.ts';

  // Go to Note (stories/008): a field that finds a note by its title, or makes one. The best match is first and opens
  // on Return. A small page of its own with Cancel at the leading edge, as iOS 18 Reminders' New List is.
  let { sheet }: { sheet: Extract<Sheet, { kind: 'goto' }> } = $props();
  const matches = $derived(rules.goto(sheet.query, app.notes));
  const typed = $derived(sheet.query.trim());
  const canMake = $derived(!!typed && !noteTitled(typed) && !titleProblem(typed, -1));

  function go(id: number) { closeSheet('goto'); open(id); }
  function make(title: string) { closeSheet('goto'); void newNote(title); }
  function submit() { if (matches[0]) go(matches[0].id); else if (canMake) make(typed); }
  // Opens ready to type (STYLE-GUIDE rule 16): the kit's search bar takes focus through becomeFirstResponder(), which the
  // shell's `autofocus` doesn't call. Return opens the best match.
  const enter = (field: HTMLElement & { becomeFirstResponder?: () => boolean }) => {
    const key = (event: KeyboardEvent) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } };
    field.addEventListener('keydown', key);
    const focus = requestAnimationFrame(() => field.becomeFirstResponder?.());
    return () => { cancelAnimationFrame(focus); field.removeEventListener('keydown', key); };
  };
</script>

<nc-stack>
  <nc-screen title="Go to Note" data-testid="goto" style="--nc-search-after: 0px">
    <nc-bar-item system-item="cancel" placement="leading" data-testid="goto-cancel" onclick={() => closeSheet('goto')}></nc-bar-item>
    <nc-search placeholder="Find or make a note" text={sheet.query} {@attach enter}
      onsearch={(event: CustomEvent<{ text: string }>) => (sheet.query = event.detail.text)}></nc-search>
    {#if matches.length || canMake}
      <nc-list>
        <nc-section header={typed ? 'Notes' : 'Recent'}>
          {#each matches as note, index (note.id)}
            <nc-row text={note.title} symbol="note.text" value={index === 0 ? 'Return' : undefined} aria-label={index === 0 ? `${note.title}, Return` : note.title}
              data-testid={'goto-' + note.id} onselect={() => go(note.id)}></nc-row>
          {/each}
          {#if canMake}
            <nc-row text={`Make “${typed}”`} symbol="plus" action data-testid="goto-make" onselect={() => make(typed)}></nc-row>
          {/if}
        </nc-section>
      </nc-list>
    {:else if !app.notes.length && !typed}
      <nc-content-unavailable-view image="note.text" text="No Notes" secondary-text={`${openNotebook()?.name ?? 'This notebook'} is empty. Type a title to make its first note.`}></nc-content-unavailable-view>
    {/if}
  </nc-screen>
</nc-stack>
