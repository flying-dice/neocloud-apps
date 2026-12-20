// The todos and their rules, with no DOM: what every story asks of them, as the prototype's Store
// (requirements/prototype/Sources/Model.swift). Plain functions over the board the node sends (app/main.luau).

/** The seven colours, in the order a new list is offered them (story 007). */
export const COLOURS = ['blue', 'red', 'orange', 'yellow', 'green', 'purple', 'brown'] as const;
export type Colour = (typeof COLOURS)[number];

export interface TodoList { id: number; name: string; colour: Colour }
export interface Todo {
  id: number;
  list: number;
  title: string;
  notes: string;
  /** A calendar day, YYYY-MM-DD, or '' (decision 009: a day, no time). */
  due: string;
  flagged: boolean;
  /** The order it was completed in, or null while open. */
  completed: number | null;
}
export interface Board { lists: TodoList[]; todos: Todo[]; listsCreated: number }

/** The five gatherings (story 001), always there above the person's own lists. */
export const SMART = ['today', 'scheduled', 'all', 'flagged', 'completed'] as const;
export type Smart = (typeof SMART)[number];
/** A place: a gathering, or one of the person's lists by its id. */
export type Place = Smart | number;

export const LIMITS = { title: 500, notes: 2000, listName: 60 } as const;

/** The system colour each list colour is drawn in. */
export const systemColour = (colour: Colour) => 'system' + colour[0].toUpperCase() + colour.slice(1);
export const colourName = (colour: Colour) => colour[0].toUpperCase() + colour.slice(1);

const SMART_TITLES: Record<Smart, string> = { today: 'Today', scheduled: 'Scheduled', all: 'All', flagged: 'Flagged', completed: 'Completed' };
/** Reminders' symbols: a calendar for Today and Scheduled, a tray for All, a flag, a tick; a list's bullets. */
const SMART_SYMBOLS: Record<Smart, string> = { today: 'calendar', scheduled: 'calendar', all: 'tray.fill', flagged: 'flag.fill', completed: 'checkmark' };
/** Reminders' colours for the gatherings. */
const SMART_COLOURS: Record<Smart, string> = { today: 'systemBlue', scheduled: 'systemRed', all: '#555555', flagged: 'systemOrange', completed: 'systemGray' };

export const isSmart = (place: Place): place is Smart => typeof place === 'string';
export const listById = (board: Board, id: number | null | undefined) => board.lists.find(list => list.id === id);
export const todoById = (board: Board, id: number | null | undefined) => board.todos.find(todo => todo.id === id);

export const placeTitle = (board: Board, place: Place) => (isSmart(place) ? SMART_TITLES[place] : listById(board, place)?.name ?? 'List');
export const placeSymbol = (place: Place) => (isSmart(place) ? SMART_SYMBOLS[place] : 'list.bullet');
/** A place's colour, as a system colour name. */
export function placeColour(board: Board, place: Place): string {
  if (isSmart(place)) return SMART_COLOURS[place];
  const list = listById(board, place);
  return list ? systemColour(list.colour) : 'systemGray';
}
/** The title's colour in the bar: the place's, except All (the label colour, as Reminders) and Completed (grey). */
export function titleColour(board: Board, place: Place): string {
  if (place === 'all') return 'label';
  if (place === 'completed') return 'secondaryLabel';
  return placeColour(board, place);
}

// ---- Days (story 005, decision 009) ----

const pad = (n: number) => String(n).padStart(2, '0');
/** A Date's calendar day, YYYY-MM-DD, in local time. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => dayKey(new Date());
/** The Date at the start of a YYYY-MM-DD day, in local time. */
export function dayDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** How a day reads: Today, Tomorrow, Yesterday or 9 Jun 2026. */
export function dayText(day: string, now = today()): string {
  const offset = Math.round((dayDate(day).getTime() - dayDate(now).getTime()) / 86400000);
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  if (offset === -1) return 'Yesterday';
  const date = dayDate(day);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
export const isOverdue = (todo: Todo, now = today()) => todo.completed === null && !!todo.due && todo.due < now;

// ---- Reading (story 001) ----

const byDay = (todos: Todo[]) => [...todos].sort((a, b) => (a.due === b.due ? a.id - b.id : a.due < b.due ? -1 : 1));

/** Lists, All and Flagged in the order added; Today and Scheduled by day, then the order added; Completed most recent first. */
export function todosIn(board: Board, place: Place, now = today()): Todo[] {
  const open = board.todos.filter(todo => todo.completed === null).sort((a, b) => a.id - b.id);
  switch (place) {
    case 'completed': return board.todos.filter(todo => todo.completed !== null).sort((a, b) => (b.completed ?? 0) - (a.completed ?? 0));
    case 'today': return byDay(open.filter(todo => todo.due && todo.due <= now));
    case 'scheduled': return byDay(open.filter(todo => todo.due));
    case 'all': return open;
    case 'flagged': return open.filter(todo => todo.flagged);
    default: return open.filter(todo => todo.list === place);
  }
}

/** Story 014: open todos whose title or notes hold the words, in any letter case, grouped by list. */
export function search(board: Board, query: string): { list: TodoList; todos: Todo[] }[] {
  const words = query.trim().toLocaleLowerCase();
  if (!words) return [];
  return board.lists
    .map(list => ({ list, todos: todosIn(board, list.id).filter(todo => (todo.title + '\n' + todo.notes).toLocaleLowerCase().includes(words)) }))
    .filter(found => found.todos.length);
}

/** A todo's grey line: its day (red once passed), its list in a gathering, then the first line of its notes. */
export function secondLine(board: Board, todo: Todo, showList: boolean, now = today()) {
  const parts: { text: string; overdue?: boolean }[] = [];
  if (todo.due) parts.push({ text: dayText(todo.due, now), overdue: isOverdue(todo, now) });
  if (showList) { const list = listById(board, todo.list); if (list) parts.push({ text: list.name }); }
  const notes = todo.notes.split('\n')[0];
  if (notes) parts.push({ text: notes });
  return parts;
}

/** Decision 004: where a todo added here goes. Undefined where nothing can be added (Completed, or no lists). */
export function targetList(board: Board, place: Place): TodoList | undefined {
  if (place === 'completed') return undefined;
  return isSmart(place) ? board.lists[0] : listById(board, place);
}

/** What a todo added in a place starts with: due today in Today and Scheduled, flagged in Flagged. */
export const newTodoFields = (place: Place, now = today()) => ({
  due: place === 'today' || place === 'scheduled' ? now : '',
  flagged: place === 'flagged',
});

// ---- Rules (stories 002, 004, 005, 007) ----

const length = (text: string) => [...new Intl.Segmenter().segment(text)].length;

/** Undefined when the title is fine, else the sentence that says why it is refused. */
export function titleProblem(title: string): string | undefined {
  if (!title.trim()) return 'A todo needs a title.';
  if (length(title) > LIMITS.title) return 'A title can have at most 500 characters.';
  return undefined;
}
export const titleTooLong = (title: string) => length(title) > LIMITS.title;
export const notesTooLong = (notes: string) => length(notes) > LIMITS.notes;

/** Why a list's name is refused: one sentence, shown under the name. */
export function nameProblem(board: Board, name: string, except?: number): string | undefined {
  const clean = name.trim();
  if (length(clean) > LIMITS.listName) return 'A list name can have at most 60 characters.';
  const other = board.lists.find(list => list.id !== except && list.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
  return other ? `There’s already a list called ${other.name}.` : undefined;
}

/** The next colour in turn, counted over every list made, so deleting one doesn't repeat a colour. */
export const nextColour = (board: Board): Colour => COLOURS[board.listsCreated % COLOURS.length];
