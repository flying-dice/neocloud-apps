// The prototype's sample data (requirements/prototype/Sources/Model.swift, Store.loadSample) in the API's shapes
// (app/main.luau), so the web UI shows what the prototype shows while it is checked against its spec. Days count from
// the moment the prototype was captured, as its own do. Writes succeed and change nothing.
//
// `kind`: undefined (the sample), 'empty' (no lists at all), or 'refuse-writes' (the sample, every change answered 500).

const pad = n => String(n).padStart(2, '0');

export function todosApi(now = Date.now(), kind) {
  const start = new Date(now);
  const day = offset => { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const todo = (id, list, title, { due = '', flagged = false, done = false, notes = '' } = {}) =>
    ({ id, list, title, notes, due, flagged, completed: done ? id : null });

  const board = kind === 'empty' ? { lists: [], todos: [], listsCreated: 0 } : {
    lists: [
      { id: 1, name: 'Personal', colour: 'blue' },
      { id: 2, name: 'Work', colour: 'purple' },
      { id: 3, name: 'Home', colour: 'green' },
      { id: 4, name: 'Groceries', colour: 'orange' },
    ],
    todos: [
      todo(1, 1, 'Send the venue deposit', { due: day(-1), flagged: true }),
      todo(2, 2, 'Review the rollout checklist', { due: day(0), notes: 'Confirm the release owner and check that the rollback steps are current.' }),
      todo(3, 1, 'Book the return train', { due: day(1), flagged: true }),
      todo(4, 3, 'Sort the toolbox'),
      todo(5, 2, 'Share the meeting notes', { done: true }),
      todo(6, 2, 'Draft the quarterly plan', { notes: 'Start from last quarter’s numbers.' }),
      todo(7, 2, 'Reply to the security review with the findings from last week’s audit and a plan for the items still open', { due: day(3) }),
      todo(8, 1, 'Renew the passport', { due: day(12), notes: 'The photos are in the top drawer.' }),
      todo(9, 3, 'Water the plants', { done: true }),
    ],
    listsCreated: 4,
  };

  return (method, path) => {
    if (method === 'GET' && path === 'board') return board;
    if (method === 'GET' && path === 'health') return { status: 'ok' };
    if (kind === 'refuse-writes') return { status: 500, body: { error: 'The node didn’t answer.' } };
    if (method === 'POST' && path === 'todos') return { status: 201, body: { id: 10, list: 'Work' } };
    if (method === 'DELETE' && /^todos\/\d+$/.test(path)) return { undo: '00000000-0000-4000-8000-000000000000' };
    if (method === 'POST' && path === 'lists') return { status: 201, body: { id: 5 } };
    if (/^todos\/\d+(\/(complete|restore))?$/.test(path) || path === 'todos/undo' || /^lists\/\d+$/.test(path)) return board;
    return undefined;
  };
}
