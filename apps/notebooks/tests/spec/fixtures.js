// The prototype's sample data (requirements/prototype/Sources/Sample.swift) in the API's shapes (app/main.luau), so the
// web UI shows what the prototype shows while it is checked against its spec. Times count back from the prototype's
// start, as its own do. Each page owns its workspace, including changes made between polls.
export const FIRST_NOTE_ID = 100;
export const FIRST_NOTEBOOK_ID = 100;
const DAY = 86400_000;
const pad = n => String(n).padStart(2, '0');
const dayTitle = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function sample(at) {
  const now = new Date(at);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  // Today's notes earlier than launch; the others at 10:00 (plus `hours` minutes, as the prototype counts) that day.
  const ago = (days, hours = 0) => new Date(days === 0 ? at - hours * 3600_000 : startOfDay - days * DAY + 10 * 3600_000 + hours * 60_000).toISOString();
  const yesterday = dayTitle(new Date(startOfDay - DAY / 2));
  const note = (id, notebook, title, body, updated, bookmarked = false) => ({ id, notebook_id: notebook, title, body, bookmarked, revision: 1, updated });
  const notebooks = [{ id: 1, name: 'Launch Plan' }, { id: 2, name: 'Research' }, { id: 3, name: 'Journal' }, { id: 4, name: 'Reading List' }];
  const notes = [
    note(1, 1, 'Launch plan', `# Launch plan

The public beta opens on **12 January**. Everything here leads up to that day; [[Beta feedback]] decides what slips.

## This week

- [x] Freeze the [[Navigation map]]
- [ ] Agree the [[Pricing]] tiers
- [ ] Draft the [[Support playbook]]
  - [ ] Ask the agents for common questions

## Milestones

| Date | Milestone |
| --- | --- |
| 5 Jan | Release candidate |
| 12 Jan | Public beta |

> Ship the smallest thing that answers the question.

\`\`\`
neoc deploy notebooks --namespace dev
\`\`\`

#launch #planning`, ago(0, 0.5), true),
    note(2, 1, 'Navigation map', `Three columns on iPad: places, the notes, the note. One stack on iPhone.

- Places: notebooks, the library, tags
- Notes: bookmarked first, then by date
- The note: read first, write on Edit

Back to the [[Launch plan]]. See also [[Onboarding flow]].

#design #launch`, ago(0, 1.2)),
    note(3, 1, 'Pricing', `Two tiers for the beta: *Personal* and *Team*. Team adds shared notebooks.

Numbers wait for [[Beta feedback]].

#launch #business`, ago(1, 4), true),
    note(4, 1, 'Beta feedback', `Twelve testers so far. The most common ask: find a note by name faster.

1. Go to Note from the keyboard
2. Today's note in one step
3. Fewer taps to tag

It changes the [[Launch plan]] and the [[Onboarding flow]].

#research #launch`, ago(3)),
    note(5, 1, 'Onboarding flow', `The first run opens an empty notebook that says what a note is, and how to make one.

#design`, ago(5)),
    note(6, 1, 'Release checklist', `- [x] Icons
- [x] Manifest
- [ ] Store text
- [ ] Screenshots

#launch`, ago(12)),
    note(7, 1, 'Press kit', `Logos, screenshots and a short story of the [[Launch plan]].

#marketing`, ago(20)),
    note(8, 1, yesterday, `Read through [[Beta feedback]] again. Go to Note matters more than the graph.

#daily`, ago(1, 9)),
    note(9, 1, 'Competitor notes, with a title long enough to be cut short in the list',
      'Most keep links in one flat folder: https://example.com/a/very/long/path/that/does/not/break/anywhere/at/all\n\n#research/competitors', ago(48)),
    note(10, 1, 'Ideas', '', ago(60)),
    note(11, 2, 'Reading notes', 'Papers on linking and recall.\n\n#reading', ago(2)),
    note(12, 2, 'Interview guide', 'Ask what they do before they open the app.', ago(9)),
    note(13, 2, 'Findings', 'See [[Reading notes]].', ago(15)),
    note(14, 3, yesterday, 'A quiet day.', ago(1)),
  ];
  return { notebooks, notes };
}

/**
 * Answers the app's requests (check.js openScreen's `api`), its times counting back from `at` (the prototype's start).
 * `screen` names a screen whose story needs the backend to answer otherwise: `unsaved` (saving fails), `conflict` (an
 * agent saved the note first) and `deleted` (another window deleted the open note after the first load).
 */
export function notebooksApi(at = Date.now(), screen = '') {
  const { notebooks, notes } = sample(at);
  let loads = 0;
  let nextNote = FIRST_NOTE_ID;
  let nextNotebook = FIRST_NOTEBOOK_ID;
  const change = (note, fields, updated = note.updated) => {
    Object.assign(note, fields, { revision: note.revision + 1, updated });
    return { ...note };
  };
  const newest = (a, b) => Number(b.bookmarked) - Number(a.bookmarked) || b.updated.localeCompare(a.updated) || b.id - a.id;
  const now = new Date(at).toISOString();
  // Inspecting the workspace must never trigger the outside change scheduled for the second load.
  function snapshot(asked = notebooks[0].id) {
    const notebook = notebooks.some(n => n.id === asked) ? asked : notebooks[0].id;
    const listed = notes.filter(n => n.notebook_id === notebook).map(n => ({ ...n }));
    const books = notebooks.map(n => ({ ...n, count: notes.filter(x => x.notebook_id === n.id).length }));
    return { notebook, notebooks: books, notes: listed.sort(newest) };
  }
  const api = (method, path, body) => {
    const route = path;
    const whole = route.match(/^workspace(?:\/(\d+))?$/);
    if (method === 'GET' && whole) {
      loads++;
      if (loads === 2) {
        if (screen === 'deleted') {
          const index = notes.findIndex(n => n.id === 3);
          if (index >= 0) notes.splice(index, 1);
        }
        if (screen === 'conflict') change(notes[0], { body: notes[0].body + '\nAn agent’s line.' }, now);
      }
      return snapshot(Number(whole[1]));
    }
    const one = route.match(/^notes\/(\d+)(\/\w+)?$/);
    const found = one && notes.find(n => n.id === Number(one[1]));
    if (one && !found) return { status: 404, body: { error: 'That note no longer exists.' } };
    if (method === 'PATCH' && one && !one[2]) {
      if (screen === 'unsaved') return { status: 500, body: { error: 'The node didn’t answer.' } };
      if ((screen === 'conflict' && loads === 1) || body.revision !== found.revision) return { status: 409, body: { error: 'This note changed somewhere else.' } };
      return change(found, { body: body.body }, now);
    }
    if (method === 'PATCH' && one?.[2] === '/bookmark') return change(found, { bookmarked: body.bookmarked });
    if (method === 'PATCH' && one?.[2] === '/title') {
      // A rename is kept, as the backend keeps it: the note's title and leading heading, and every link to it.
      const old = found.title;
      const pattern = new RegExp('\\[\\[\\s*' + old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*((#[^\\]|]*)?(\\|[^\\]]*)?)\\]\\]', 'gi');
      // Preserve the prototype's displayed time during a rename. Bump each changed note once.
      for (const note of notes.filter(n => n.notebook_id === found.notebook_id)) {
        const rewritten = note.body.replace(pattern, (_, suffix) => `[[${body.title}${suffix}]]`);
        if (note === found) {
          const heading = '# ' + old;
          const text = rewritten.replace(/^# [^\n]+/, line => line.toLowerCase() === heading.toLowerCase() ? '# ' + body.title : line);
          change(note, { title: body.title, body: text });
        } else if (rewritten !== note.body) change(note, { body: rewritten });
      }
      return { ...found };
    }
    if (method === 'DELETE' && found) {
      notes.splice(notes.indexOf(found), 1);
      return { status: 204, body: null };
    }
    if (method === 'DELETE' && /^notebooks\/\d+$/.test(route)) {
      const id = Number(route.split('/')[1]);
      const index = notebooks.findIndex(book => book.id === id);
      if (index < 0 || notebooks.length === 1) return { status: 400, body: { error: 'Cannot delete this notebook.' } };
      notebooks.splice(index, 1);
      for (let i = notes.length - 1; i >= 0; i--) {
        if (notes[i].notebook_id === id) notes.splice(i, 1);
      }
      return { status: 204, body: null };
    }
    if (method === 'POST' && route === 'notes') {
      let title = body.title ?? 'Untitled';
      if (body.title == null) {
        const taken = notes.filter(n => n.notebook_id === body.notebook_id).map(n => n.title.toLowerCase());
        for (let i = 2; taken.includes(title.toLowerCase()); i++) title = 'Untitled ' + i;
      }
      const existing = notes.find(n => n.notebook_id === body.notebook_id && n.title.toLowerCase() === title.toLowerCase());
      if (existing && body.follow) return { ...existing };
      if (existing) return { status: 409, body: { error: 'That title is taken.' } };
      // Kept, as the backend keeps it, so the next refresh still lists it.
      const made = { id: nextNote++, notebook_id: body.notebook_id, title, body: '', bookmarked: false, revision: 1, updated: new Date(at).toISOString() };
      notes.push(made);
      return { status: 201, body: { ...made } };
    }
    if (method === 'POST' && route === 'notebooks') {
      const book = { id: nextNotebook++, name: body.name };
      notebooks.push(book);
      return { status: 201, body: { ...book, count: 0 } };
    }
    return undefined;
  };
  return Object.assign(api, { snapshot });
}
