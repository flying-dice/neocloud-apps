// The prototype's sample data (requirements/prototype/Sources/Model.swift, Store.loadSample) in the API's shapes
// (app/main.luau), so the web UI shows what the prototype shows while it is checked against its spec. Days count from
// the moment the prototype was captured, as its own do. Each scenario owns its board, including later polls.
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

  let nextTodo = 10, nextList = 5, completion = 10;
  let removed;
  const undo = '00000000-0000-4000-8000-000000000000';
  return (method, path, body) => {
    if (method === 'GET' && path === 'board') return board;
    if (method === 'GET' && path === 'health') return { status: 'ok' };
    if (kind === 'refuse-writes') return { status: 500, body: { error: 'The node didn’t answer.' } };
    if (method === 'POST' && path === 'todos') {
      const list = board.lists.find(l => l.id === body.list);
      if (!list) return { status: 404, body: { error: 'No such list.' } };
      const id = nextTodo++;
      board.todos.push({ ...body, id, completed: null });
      return { status: 201, body: { id, list: list.name } };
    }
    if (method === 'POST' && path === 'lists') {
      const id = nextList++;
      board.lists.push({ ...body, id });
      board.listsCreated++;
      return { status: 201, body: { id } };
    }
    if (method === 'POST' && path === 'todos/undo' && removed && body.undo === undo) {
      board.todos.push(removed);
      board.todos.sort((a, b) => a.id - b.id);
      removed = undefined;
      return board;
    }

    const item = /^todos\/(\d+)(?:\/(complete|restore))?$/.exec(path);
    if (item) {
      const task = board.todos.find(t => t.id === Number(item[1]));
      if (!task) return undefined;
      if (method === 'POST' && item[2]) task.completed = item[2] === 'complete' ? completion++ : null;
      else if (method === 'PUT' && !item[2]) Object.assign(task, body);
      else if (method === 'DELETE' && !item[2]) {
        removed = task;
        board.todos = board.todos.filter(t => t !== task);
        return { undo };
      } else return undefined;
      return board;
    }

    const match = /^lists\/(\d+)$/.exec(path);
    if (match) {
      const list = board.lists.find(l => l.id === Number(match[1]));
      if (!list) return undefined;
      if (method === 'PUT') Object.assign(list, body);
      else if (method === 'DELETE' && board.lists.length > 1) {
        board.lists = board.lists.filter(l => l !== list);
        board.todos = board.todos.filter(t => t.list !== list.id);
        if (removed?.list === list.id) removed = undefined;
      } else return undefined;
      return board;
    }
    return undefined;
  };
}
