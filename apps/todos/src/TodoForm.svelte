<script lang="ts">
  import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';
  import AutoText from './AutoText.svelte';
  import TileLabel from './TileLabel.svelte';
  import { app, deleteTodo, setDue, setFlag, updateTodo } from './store.svelte.ts';
  import { colourVar } from './colour.ts';
  import { dayDate, dayKey, dayText, isOverdue, listById, notesTooLong, systemColour, titleTooLong, type Todo } from './todos.ts';

  // A todo's details (stories 004, 005, 006), as the rows of iOS 18 Reminders' Details sheet on a page (decision 008):
  // title and notes; Due Date (a switch, the day under its name, the month's days below) and Flag; the list it is in;
  // Delete Todo. Each change is kept at once (decision 002); a title left blank comes back as it was and says why under
  // it (decision 010).
  let { todo }: { todo: Todo } = $props();
  // What the fields show: kept as typed, while the board follows the node (the form is made again for another todo).
  // svelte-ignore state_referenced_locally
  let title = $state(todo.title);
  // svelte-ignore state_referenced_locally
  let notes = $state(todo.notes);
  // svelte-ignore state_referenced_locally
  let titleBefore = todo.title;
  let titleProblem = $state<string | null>(null);
  const list = $derived(listById(app.board, todo.list));
  const dueText = $derived(todo.due ? dayText(todo.due, app.now) : '');

  function typedTitle(text: string) {
    title = text;
    if (titleTooLong(text)) { titleProblem = 'A title can have at most 500 characters.'; return; }
    if (!text.trim()) return; // A blank title waits for the person to leave the field (story 004).
    titleProblem = null;
    if (text !== todo.title) updateTodo(todo.id, { title: text });
  }
  function leftTitle() {
    if (title.trim() && !titleTooLong(title)) return;
    // Left blank, or too long: the title from before this edit comes back, and says why.
    titleProblem = title.trim() ? 'A title can have at most 500 characters.' : 'A todo needs a title.';
    title = titleBefore;
    if (todo.title !== titleBefore) updateTodo(todo.id, { title: titleBefore });
  }
  function typedNotes(text: string) {
    notes = text;
    if (!notesTooLong(text) && text !== todo.notes) updateTodo(todo.id, { notes: text });
  }
  const dueSwitch = (event: CustomEvent<{ isOn?: boolean }>) => setDue(todo.id, event.detail?.isOn ? todo.due || app.now : '');
</script>

<nc-list>
  <nc-section>
    <nc-row selectable="false">
      <span class="field">
        <AutoText value={title} placeholder="Title" singleParagraph testid="title" oninput={typedTitle}
          onfocus={() => (titleBefore = todo.title)} onblur={leftTitle} />
        {#if titleProblem}<span class="refused" role="alert">{titleProblem}</span>{/if}
      </span>
    </nc-row>
    <nc-row selectable="false">
      <span class="field">
        <AutoText value={notes} placeholder="Notes" lines={3} secondary testid="notes" oninput={typedNotes} />
        {#if notesTooLong(notes)}<span class="refused" role="alert">Notes can have at most 2,000 characters.</span>{/if}
      </span>
    </nc-row>
  </nc-section>
  <nc-section>
    <!-- Reminders' Date: a switch, the day under its name, and (tapping it) the month's days below. -->
    <nc-row selectable="false">
      <span class="due" data-separator="tile-15">
        <button class="label" data-action data-testid="due-date" aria-label={todo.due ? `Due Date, ${dueText}` : 'Due Date'}
          onclick={() => { if (todo.due) app.calendar = !app.calendar; }}>
          <img src={iconTile('calendar', 'systemRed', 30)} alt="" width="30" height="30" />
          <span class="names">
            <span class="name">Due Date</span>
            {#if todo.due}<span class="day" style:color={isOverdue(todo, app.now) ? colourVar('systemRed') : 'var(--nc-tint)'}>{dueText}</span>{/if}
          </span>
        </button>
      </span>
      <nc-switch slot="accessory" aria-label={todo.due ? `Due Date, ${dueText}` : 'Due Date'} isOn={!!todo.due} onvalueChanged={dueSwitch}></nc-switch>
    </nc-row>
    {#if todo.due && app.calendar}
      <nc-row selectable="false">
        <nc-date-picker class="calendar" preferred-date-picker-style="inline" style="--cal-row: 45.67px" date={dayDate(todo.due)}
          onvalueChanged={(event: CustomEvent<{ date: Date }>) => setDue(todo.id, dayKey(event.detail.date))}></nc-date-picker>
      </nc-row>
    {/if}
    <nc-row selectable="false">
      <TileLabel symbol="flag.fill" colour="systemOrange" text="Flag" gap={15} />
      <nc-switch slot="accessory" aria-label="Flag" isOn={todo.flagged}
        onvalueChanged={(event: CustomEvent<{ isOn?: boolean }>) => setFlag(todo.id, !!event.detail?.isOn)}></nc-switch>
    </nc-row>
  </nc-section>
  {#if list}
    <nc-section>
      <!-- Shown, not changed (story 005). -->
      <nc-row selectable="false"><TileLabel symbol="list.bullet" colour={systemColour(list.colour)} text="List" value={list.name} gap={15} /></nc-row>
    </nc-section>
  {/if}
  <nc-section>
    <!-- One step, asking nothing; ⌘Z brings it back (decision 005). -->
    <nc-row text="Delete Todo" destructive data-testid="delete-todo" onselect={() => deleteTodo(todo.id)}></nc-row>
  </nc-section>
</nc-list>

<style>
  .field { display: grid; row-gap: 4px; width: 100%; padding-block: 11px; }
  .refused { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-system-red); }
  .due { display: flex; align-items: center; width: 100%; min-height: 59px; }
  .label { all: unset; display: flex; align-items: center; gap: 15px; cursor: default; }
  .label img { flex: none; display: block; }
  .names { display: grid; row-gap: 1px; }
  .name { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); }
  .day { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); }
  /* As SwiftUI's graphical DatePicker in a Form row: 11 pt above and below it, its weeks 45.67 pt apart (the kit's inline
     picker keeps UIKit's 43.67 pt in a list row; README: shared need). */
  .calendar { width: 100%; margin-block: 11px; }
</style>
