// The prototype's sample data (requirements/prototype/Sources/Model.swift, Sample) in the API's shapes (app/main.luau),
// so the web UI shows what the prototype shows while it is checked against its spec. Times count back from when the
// prototype started, as its own do. Writes survive board refreshes; `mode` is the screen's `web.api`: "empty" (no
// notes), "fail-saves" (every save fails), or none. `query.text` is the search's words, when the path comes without them.
const MINUTE = 60_000, HOUR = 3_600_000, DAY = 86_400_000;

export const FIRST_CREATED_ID = 101;

const sampleFolders = [
  { id: 1, name: 'Notes' },
  { id: 2, name: 'Work' },
  { id: 3, name: 'Recipes' },
  { id: 4, name: 'Ideas' },
  { id: 5, name: 'Receipts, warranties and the manuals for things in the house' },
];

/** Meeting notes near the 20,000-character limit (19,240 characters). */
function nearLimit() {
  const line = 'Agreed to move every app onto the shell before the release, one at a time, each checked against its prototype. ';
  let text = 'Planning meeting transcript\n';
  while (text.length + line.length <= 19_240) text += line;
  return text + '.'.repeat(19_240 - text.length);
}

function notes(now) {
  const ago = ms => now - ms;
  // Yesterday at 23:00, local time: in Yesterday at any hour.
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  const lateYesterday = midnight.getTime() - HOUR;
  const note = (id, folder, text, edited, extra = {}) => ({ id, folder, text, pinned: false, edited, deleted: null, ...extra });
  return [
    note(1, 1, 'Shopping\nMilk, eggs, coffee beans\nBatteries for the remote\nWrapping paper', ago(MINUTE), { pinned: true }),
    note(2, 2, 'Shell rollout\nOne set of elements for every app: nc-app, nc-stack, nc-screen, nc-list.\nThe install configuration is one Vite plugin.', ago(2 * DAY), { pinned: true }),
    note(3, 1, 'Christmas cards\nStill to send: Grandma, the neighbours, the team at work.', ago(3 * MINUTE)),
    note(4, 1, 'Call the plumber about the boiler', ago(5 * MINUTE)),
    note(5, 2, 'Review notes\nMove Chats and Assistants onto the shell elements.\nCheck the bar on iOS 18.', lateYesterday),
    note(6, 3, 'Mince pies\n250 g flour, 125 g butter, 1 egg, a jar of mincemeat.\n200 °C for 20 minutes.', ago(3 * DAY)),
    note(7, 4, 'App ideas\nA timer that knows about the oven.\nA shared shopping list.', ago(4 * DAY)),
    note(8, 1, 'A first line that goes on well past the width of any list, so that it has to be cut short with an ellipsis\nAnd a second line that is just as long, and is cut short in the same way where it runs out of room.', ago(5 * DAY)),
    note(9, 4, 'Gift list\nA good torch for Dad, the new Le Guin collection for Sam.', ago(6 * DAY)),
    note(10, 2, 'Deploy checklist\nBuild, seal, upload, wait for the listener.', ago(9 * DAY)),
    note(11, 5, 'Boiler service\nNext one due in March. The engineer’s number is in the folder.', ago(15 * DAY)),
    note(12, 3, 'Mulled wine\nRed wine, orange, cloves, cinnamon, a little sugar. Warm, never boil.', ago(40 * DAY)),
    note(13, 1, nearLimit(), ago(400 * DAY)),
    note(20, 2, 'Old standup notes\nMonday: the bar’s hairline. Tuesday: the search field’s place.', ago(12 * DAY), { deleted: ago(3 * DAY) }),
    note(21, 1, 'Parking\nLevel 3, bay 42', ago(2 * DAY), { deleted: ago(DAY) }),
  ];
}

// The backend's own wording of a note's title and preview (note_title, note_preview in app/main.luau).
const lines = text => text.split(/\r\n|[\n\r\u2028\u2029]/).map(line => line.trim()).filter(Boolean);
const summary = ({ text, ...note }) => ({ ...note, title: (lines(text)[0] ?? '').slice(0, 120) || 'New Note', preview: lines(text)[1] ?? 'No additional text' });

/** Answers the app's requests (check.js openScreen's `api`). */
export function notesApi(at = Date.now(), mode, query = { text: '' }) {
  let folders = sampleFolders.slice();
  let nextId = FIRST_CREATED_ID;
  let all = mode === 'empty' ? [] : notes(at);
  const find = id => all.find(note => note.id === id);
  return (method, path, body) => {
    const [route, search = ''] = path.split('?');
    if (method === 'GET' && route === 'board') return { folders, notes: all.filter(n => n.text.trim()).map(summary).sort((a, b) => b.edited - a.edited) };
    if (method === 'GET' && route === 'search') {
      const words = (new URLSearchParams(search).get('q') ?? query.text).toLowerCase().split(/\s+/).filter(Boolean);
      return { ids: words.length ? all.filter(n => n.deleted === null && words.every(w => n.text.toLowerCase().includes(w))).sort((a, b) => b.edited - a.edited).map(n => n.id) : [] };
    }
    if (method === 'POST' && route === 'notes') {
      const note = { id: nextId++, folder: body.folder, text: '', pinned: false, edited: at, deleted: null };
      all.push(note);
      return note;
    }
    if (method === 'POST' && route === 'folders') {
      const folder = { id: nextId++, name: body.name.trim() };
      folders.push(folder);
      return folder;
    }
    if (method === 'DELETE' && /^folders\/\d+$/.test(route)) {
      const id = Number(route.split('/')[1]);
      if (id === folders[0].id) return { status: 409, body: { error: "The first folder can't be deleted." } };
      folders = folders.filter(f => f.id !== id);
      // Blank notes disappear. Other notes wait in Recently Deleted with Notes as their fallback folder.
      all = all.filter(n => n.folder !== id || n.text.trim()).map(n => n.folder !== id ? n :
        { ...n, folder: folders[0].id, deleted: n.deleted ?? at, pinned: false });
      return { ok: true };
    }
    const one = route.match(/^notes\/(\d+)(?:\/(\w+))?$/);
    if (!one) return undefined;
    const note = find(Number(one[1]));
    if (!note) return { status: 404, body: { error: 'There is no such note.' } };
    const action = one[2];
    if (method === 'GET' && !action) return note;
    if (method === 'PUT' && !action) {
      if (mode === 'fail-saves') return { status: 500, body: { error: 'The node didn’t answer.' } };
      // The capture clock is fixed. Each real edit still needs a fresh timestamp for the next poll.
      if (body.text !== note.text) Object.assign(note, { text: body.text, edited: Math.max(at, note.edited + 1) });
      return note;
    }
    if (method === 'DELETE' && !action) {
      if (!note.deleted && note.text.trim()) return { status: 409, body: { error: 'Only a deleted note can be deleted forever.' } };
      all.splice(all.indexOf(note), 1);
      return { ok: true };
    }
    if (method !== 'POST') return undefined;
    if (action === 'pin') return Object.assign(note, { pinned: body.pinned });
    if (action === 'move') return Object.assign(note, { folder: body.folder });
    if (action === 'trash') {
      if (note.text.trim()) return Object.assign(note, { deleted: at, pinned: false });
      all.splice(all.indexOf(note), 1);
      return null;
    }
    if (action === 'recover') return Object.assign(note, { deleted: null });
    return undefined;
  };
}
