<script>
  import { onMount, tick, untrack } from 'svelte';
  import Popup from 'framework7-svelte/components/popup.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import Block from 'framework7-svelte/components/block.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { f7, f7ready } from 'framework7-svelte/shared/f7.js';
  import { field, itemLink, linkClick } from './attachments.js';
  import { colourTitle, dateFor, labelFor, listTint, localDay } from './board.js';
  import { addList, app, chooseColour, closeSheet, focusSheet, forgetPopup, pickDue, reducedMotion, saveDue } from './todos.svelte.js';

  /** The sheet: a Framework7 Popup for Due Day and New List. It opens when mounted and closes once the window has no
   *  form (todos.svelte.js); the window forgets it only once Framework7 reports it closed, so a sheet dismissed or
   *  replaced while it opens or closes never gets a late callback. */
  let { popup } = $props();
  const key = untrack(() => popup.key);
  const animate = !reducedMotion.matches;

  let sheet = $derived(app.sheet);
  // New List's Add, its announced state and Enter submission share one rule
  let addBlocked = $derived(sheet?.kind === 'new-list' && (!sheet.name.trim() || sheet.busy));
  let popupRef;
  let closed = false;
  let calendarEl = $state();
  let calendar;

  onMount(() => {
    f7ready(() => {
      if (!closed) popupRef.instance().open(animate);
    });
    return () => calendar?.destroy();
  });
  $effect(() => {
    if (!app.sheet) untrack(close);
  });

  // A new form can reuse an open popup before the previous close animation starts.
  // Focus its own controls once Svelte has replaced the prior form.
  $effect(() => {
    const form = sheet;
    if (!form || !popup.open) return;
    let active = true;
    void tick().then(() => {
      if (active && !closed && app.sheet === form && app.popup?.key === key) afterOpen();
    });
    return () => { active = false; };
  });

  // Due Day's calendar: Framework7's inline Calendar, kept on the sheet's day as Today, Tomorrow, Next Week and Clear
  // Date change it, with no day chosen while the todo has none. Made afresh when the sheet shows another form.
  $effect(() => {
    const container = calendarEl;
    if (!container) return;
    const made = f7.calendar.create({
      containerEl: container, value: untrack(() => (app.sheet?.due ? [dateFor(app.sheet.due)] : [])),
      firstDay: 0, weekendDays: [], touchMove: false, yearSelector: false, monthPicker: false, animate,
      on: {
        // After Framework7 has marked the shown month and the chosen day
        init: () => requestAnimationFrame(reachable),
        monthYearChangeEnd: () => requestAnimationFrame(reachable),
        change(_, value) {
          if (app.sheet?.kind === 'due' && value?.[0]) app.sheet.due = localDay(value[0]);
          requestAnimationFrame(reachable);
        },
      },
    });
    calendar = made;
    return () => { made.destroy(); if (calendar === made) calendar = null; };
  });
  // A todo without a due day carries null and Clear Date stores '': both leave no day chosen. The day is read before
  // the calendar check so the effect keeps tracking it while the calendar is made.
  $effect(() => {
    if (app.sheet?.kind !== 'due') return;
    const due = app.sheet.due;
    if (!calendar) return;
    const current = calendar.getValue()?.[0];
    if (due && (!current || localDay(current) !== due)) calendar.setValue([dateFor(due)]);
    if (!due && current) {
      calendar.setValue([]);
      requestAnimationFrame(reachable);
    }
  });

  // Framework7 draws the calendar's arrows as links without a target and its days as boxes. They become buttons: the
  // arrows named, the month's days a grid with one Tab stop (the chosen day, else today, else the 1st) that the arrow
  // keys, Home and End move, each named by its full date and pressed when chosen.
  const dayName = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' });
  const days = () => [...(calendarEl?.querySelectorAll('.calendar-month-current .calendar-day:not(.calendar-day-prev):not(.calendar-day-next)') ?? [])];
  function reachable() {
    if (!calendarEl) return;
    for (const [selector, label] of [['.calendar-prev-month-button', 'Previous Month'], ['.calendar-next-month-button', 'Next Month']]) {
      const arrow = calendarEl.querySelector(selector);
      if (!arrow) continue;
      arrow.tabIndex = 0;
      arrow.setAttribute('role', 'button');
      arrow.setAttribute('aria-label', label);
    }
    const list = days();
    const stop = list.find(day => day.classList.contains('calendar-day-selected'))
      ?? list.find(day => day.classList.contains('calendar-day-today')) ?? list[0];
    for (const day of calendarEl.querySelectorAll('.calendar-day')) {
      const shown = list.includes(day);
      day.setAttribute('role', 'button');
      day.tabIndex = day === stop ? 0 : -1;
      if (shown) day.removeAttribute('aria-hidden');
      else day.setAttribute('aria-hidden', 'true');
      const date = new Date(Number(day.dataset.year), Number(day.dataset.month), Number(day.dataset.day));
      day.setAttribute('aria-label', dayName.format(date));
      day.setAttribute('aria-pressed', String(day.classList.contains('calendar-day-selected')));
    }
  }
  function calendarKeys(event) {
    const target = event.target;
    if ((event.key === 'Enter' || event.key === ' ') && target.matches('[role="button"]')) {
      event.preventDefault();
      event.stopPropagation();
      target.click();
      if (target.classList.contains('calendar-day')) requestAnimationFrame(() => calendarEl?.querySelector('.calendar-day[tabindex="0"]')?.focus());
      return;
    }
    const list = days();
    const at = list.indexOf(target);
    if (at < 0) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    const next = step ? list[at + step] : event.key === 'Home' ? list[0] : event.key === 'End' ? list.at(-1) : null;
    if (!step && !next) return;
    event.preventDefault();
    if (!next) return;
    target.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  }

  function close() {
    if (closed) return;
    closed = true;
    const live = popupRef?.instance();
    if (live?.opened) live.close(animate);
    else forgetPopup(key);
  }

  function onOpened() {
    if (app.popup?.key !== key) return;
    app.popup.open = true;
    focusSheet();
  }

  // A previous popup can finish dismissing during this one's opening
  // transition. Restore focus only if the user hasn't moved within the new sheet.
  function afterOpen() {
    if (closed || app.popup?.key !== key || !app.sheet) return;
    const surface = popupRef.instance().el;
    if (surface === document.activeElement || !surface.contains(document.activeElement)) focusSheet();
  }

  function onClosing() {
    closed = true;
    if (app.popup?.key === key) app.popup.open = false;
    // A swipe or backdrop tap closes Framework7's popup on its own: the form goes with it.
    if (app.sheet) closeSheet();
  }
</script>

<Popup bind:this={popupRef} {animate} class="td-sheet" role="dialog" aria-modal="true"
  aria-labelledby={sheet?.kind === 'new-list' ? 'new-list-title' : 'due-title'}
  data-testid={sheet?.kind === 'new-list' ? 'todos-new-list-sheet' : 'todos-due-sheet'}
  onPopupOpen={onOpened} onPopupOpened={afterOpen} onPopupClose={onClosing} onPopupClosed={() => forgetPopup(key)}>
  {#if sheet?.kind === 'due'}
    <!-- The bar in its own box: Framework7 offsets every top toolbar after a navbar, the calendar's month bar too -->
    <div class="td-sheet-bar">
      <Navbar outline={false} class="nc-centered">
        {#snippet left()}<Link role="button" data-testid="todos-due-cancel" onclick={closeSheet}>Cancel</Link>{/snippet}
        {#snippet title()}<h2 id="due-title" class="td-bar-title">Due Day</h2>{/snippet}
        {#snippet right()}<Link role="button" class="td-strong" data-testid="todos-due-save" onclick={saveDue}>Save</Link>{/snippet}
      </Navbar>
    </div>
    <div class="td-sheet-body">
      <Block class="td-quick-days">
        <Button type="button" tonal round id="due-today" onclick={() => pickDue(0)}>Today</Button>
        <Button type="button" tonal round onclick={() => pickDue(1)}>Tomorrow</Button>
        <Button type="button" tonal round onclick={() => pickDue(7)}>Next Week</Button>
      </Block>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div class="td-calendar" bind:this={calendarEl} role="group" aria-label="Due day" data-testid="todos-due-calendar"
        onkeydown={calendarKeys}></div>
      <BlockFooter class="td-due-now" aria-live="polite">Due: {labelFor(sheet.due)}</BlockFooter>
      <List strong inset dividers>
        <ListItem link="#" title="Clear Date" noChevron class="td-danger" disabled={!sheet.due} {@attach linkClick(() => pickDue(null))}
          {@attach itemLink({ role: 'button', 'aria-label': 'Clear Date', tabindex: sheet.due ? 0 : -1,
            'aria-disabled': sheet.due ? null : 'true', 'data-testid': 'todos-due-clear' })} />
      </List>
    </div>
  {:else if sheet?.kind === 'new-list'}
    <form class="td-sheet-form" novalidate onsubmit={event => { event.preventDefault(); void addList(); }}>
      <Navbar outline={false} class="nc-centered">
        {#snippet left()}<Link role="button" data-testid="todos-new-list-cancel" onclick={closeSheet}>Cancel</Link>{/snippet}
        {#snippet title()}<h2 id="new-list-title" class="td-bar-title">New List</h2>{/snippet}
        {#snippet right()}
          <Link role="button" class="td-strong" disabled={addBlocked} aria-disabled={String(addBlocked)}
            tabindex={addBlocked ? -1 : 0}
            data-testid="todos-add-list" onclick={() => void addList()}>Add</Link>
        {/snippet}
      </Navbar>
      <!-- The form's default button: Add is a bar link, so this one gives Enter in the name implicit submission, and
           while it is disabled Enter submits nothing. Hidden from the Tab order and assistive technology. -->
      <button type="submit" class="td-visually-hidden" tabindex="-1" aria-hidden="true" disabled={addBlocked}>Add</button>
      <div class="td-sheet-body">
        <List strong inset dividers>
          <ListInput label="Name" type="text" name="list-name" value={sheet.name} placeholder="List name" autocomplete="off"
            disabled={sheet.busy} oninput={event => { sheet.name = event.target.value; sheet.error = ''; }}
            {@attach field({ id: 'list-name', 'aria-label': 'List name', 'aria-invalid': String(!!sheet.error),
              'aria-describedby': sheet.error ? 'list-error' : null, 'data-testid': 'todos-list-name' })} />
          <ListItem link="#" title="Colour" after={colourTitle(sheet.colour)} {@attach linkClick(link => chooseColour(link))}
            {@attach itemLink({ role: 'button', 'aria-haspopup': 'menu', 'aria-label': 'Colour, ' + colourTitle(sheet.colour),
              'data-testid': 'todos-list-colour', id: 'todos-list-colour' })}>
            {#snippet media()}<Icon f7="circle_fill" class="td-swatch" style="color: {listTint(sheet.colour)}" aria-hidden="true" />{/snippet}
          </ListItem>
        </List>
        {#if sheet.error}<BlockFooter id="list-error" class="td-error" role="alert">{sheet.error}</BlockFooter>{/if}
      </div>
    </form>
  {/if}
</Popup>
