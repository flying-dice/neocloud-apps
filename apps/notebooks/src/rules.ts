// The rules the stories set, as the prototype's Rules (requirements/prototype/Sources/Model.swift) has them, with no DOM:
// what a note's tags, links, excerpt and backlinks are, how times read, how search and Go to Note rank, what a title may
// be, and where the graph puts each note.
import type { Note } from './types.ts';

export const MAX_TITLE = 120;
export const MAX_BODY = 200_000;
export const WARN_BODY = 190_000;
export const MAX_NOTEBOOK_NAME = 60;
export const MAX_QUERY = 200;

const WORD = /[\p{L}\p{N}_\-/]/u;
const trim = (text: string) => text.replace(/^[ \t]+|[ \t]+$/g, '');
const isDigits = (text: string) => /^\p{N}+$/u.test(text);

/** Whether two titles are the same, ignoring capitals and the spaces around them. */
export const same = (a: string, b: string) => trim(a).toLowerCase() === trim(b).toLowerCase();

// MARK: Tags (stories/006)

/** The lines outside fenced code. */
export function prose(body: string): string[] {
  let fenced = false;
  const lines: string[] = [];
  for (const line of body.split('\n')) {
    if (trim(line).startsWith('```')) { fenced = !fenced; continue; }
    if (!fenced) lines.push(line);
  }
  return lines;
}

const stripInlineCode = (line: string) => line.replace(/`[^`]*`/g, ' ');
const stripLinks = (line: string) => line.replace(/\[\[[^\]]*\]\]/g, ' ').replace(/https?:\/\/\S+/g, ' ');

/** The note's tags: `#tag` outside code, headings, links and web addresses; lower-cased; not all digits. */
export function tags(body: string): string[] {
  const found: string[] = [];
  for (const line of prose(body)) {
    const trimmed = trim(line);
    if (trimmed.startsWith('#') && trimmed.replace(/^#+/, '').startsWith(' ')) continue;
    const chars = [...stripInlineCode(stripLinks(line))];
    let i = 0;
    while (i < chars.length) {
      if (chars[i] === '#' && (i === 0 || /\s/.test(chars[i - 1]) || chars[i - 1] === '(')) {
        let j = i + 1;
        while (j < chars.length && WORD.test(chars[j])) j++;
        const tag = chars.slice(i + 1, j).join('').toLowerCase();
        if (tag && !isDigits(tag) && !found.includes(tag)) found.push(tag);
        i = j;
      } else i++;
    }
  }
  return found;
}

// MARK: Links (stories/004 and 005)

const LINK = /\[\[([^\]|#]+)(#[^\]|]*)?(\|[^\]]*)?\]\]/g;

/** The titles a line links to: `[[Title]]`, `[[Title|shown]]`, `[[Title#Heading]]`, outside inline code. */
export function linksInLine(line: string): string[] {
  return [...line.replace(/`[^`]*`/g, m => ' '.repeat(m.length)).matchAll(LINK)].map(match => trim(match[1]));
}

export const links = (body: string) => prose(body).flatMap(linksInLine);

/** A leading `# Title` that repeats the title, with the blank lines around it: the part of the Markdown the title line
 *  stands for while writing (decisions/004). Empty when the text has none. */
export function head(body: string, title: string): string {
  const lines = body.split('\n');
  let n = 0;
  while (n < lines.length && !trim(lines[n])) n++;
  if (n >= lines.length || !same(lines[n], '# ' + title)) return '';
  n++;
  while (n < lines.length && !trim(lines[n])) n++;
  return lines.slice(0, n).join('\n') + (n < lines.length ? '\n' : '');
}

// MARK: Excerpts and times (stories/001)

/** A line without its Markdown marks: list and quote marks, task boxes, emphasis, code ticks, link brackets. */
export function plain(line: string): string {
  let text = trim(line);
  for (const pattern of [/^#+\s*/, /^>\s*/, /^[-*+]\s+\[[ xX]\]\s*/, /^[-*+]\s+/, /^\d+\.\s+/]) text = text.replace(pattern, '');
  text = text.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]#|]+)[^\]]*\]\]/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  for (const mark of ['**', '__', '~~', '==', '`', '*']) text = text.split(mark).join('');
  return trim(text);
}

/** The first line that isn't a heading, Markdown marks removed, cut at 160 characters; else the first heading. */
export function excerpt(body: string): string {
  const lines = prose(body).map(trim).filter(Boolean);
  const line = lines.find(l => !l.startsWith('#')) ?? (lines[0] ? lines[0].replace(/^#+/, '') : '');
  return [...plain(line)].slice(0, 160).join('');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
/** Calendar days from `date` to `now`, by the local calendar. */
const daysBetween = (date: Date, now: Date) => Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
const clock = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** `14:05` today, `Yesterday`, else `9 Jun 2026`. */
export function time(date: Date, now: Date): string {
  const days = daysBetween(date, now);
  if (days === 0) return clock(date);
  if (days === 1) return 'Yesterday';
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

/** The date a note last changed, as iOS 18 Notes shows it above the text: `20 December 2026 at 09:12`. */
export const edited = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()} at ${clock(date)}`;

/** iOS 18 Notes' date groups: Today, Yesterday, Previous 7 Days, Previous 30 Days, then each month. */
export function group(date: Date, now: Date): string {
  const days = daysBetween(date, now);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return 'Previous 7 Days';
  if (days <= 30) return 'Previous 30 Days';
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Today's note's title: `2026-12-20`. */
export const dayTitle = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// MARK: Titles (stories/010) and notebooks (stories/013)

/** Why a title can't be used, or null. */
export function titleProblem(title: string, others: string[]): string | null {
  const name = trim(title);
  if (!name) return 'A note needs a title.';
  if ([...name].length > MAX_TITLE) return `A title can be at most ${MAX_TITLE} characters.`;
  if (/[[\]|#^]/.test(name)) return 'A title can’t contain [ ] | # or ^.';
  const other = others.find(o => same(o, name));
  return other ? `Another note is called “${other}”.` : null;
}

/** Why a notebook's name can't be used, or null. */
export function notebookProblem(name: string, others: string[]): string | null {
  const trimmed = trim(name);
  if (!trimmed) return 'A notebook needs a name.';
  if ([...trimmed].length > MAX_NOTEBOOK_NAME) return `A name can be at most ${MAX_NOTEBOOK_NAME} characters.`;
  const other = others.find(o => same(o, trimmed));
  return other ? `There is already a notebook called “${other}”.` : null;
}

// MARK: Go to Note (stories/008)

const newest = (a: Note, b: Note) => b.updated.localeCompare(a.updated) || b.id - a.id;

/** Exact, then prefix, then contains, then the letters in order; at most 8. Blank: the most recent 8. */
export function goto(query: string, notes: Note[]): Note[] {
  const q = trim(query).toLowerCase();
  const recent = [...notes].sort(newest);
  if (!q) return recent.slice(0, 8);
  const score = (title: string): number | null => {
    const t = title.toLowerCase();
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (t.includes(q)) return 2;
    let rest = t;
    for (const c of q) {
      const at = rest.indexOf(c);
      if (at < 0) return null;
      rest = rest.slice(at + c.length);
    }
    return 3;
  };
  return recent.map(note => [note, score(note.title)] as const).filter(([, s]) => s !== null)
    .sort((a, b) => (a[1] as number) - (b[1] as number)).map(([note]) => note).slice(0, 8);
}

// MARK: The graph (stories/014)

/**
 * Each note's place in a unit square, the same every time for the same notes: Fruchterman and Reingold's force layout,
 * started from a circle in title order, with a pull to the centre so notes nothing links to stay near, and a fixed
 * number of steps. Places are kept inside the square, then stretched to fill it.
 */
export function layout(notes: Note[], edges: [number, number][]): Map<number, { x: number; y: number }> {
  const ordered = [...notes].sort((a, b) => (a.title.toLowerCase() < b.title.toLowerCase() ? -1 : a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0));
  const n = ordered.length;
  const pos = new Map<number, { x: number; y: number }>();
  if (n <= 1) { for (const note of ordered) pos.set(note.id, { x: 0.5, y: 0.5 }); return pos; }
  ordered.forEach((note, i) => {
    const a = (i / n) * 2 * Math.PI;
    pos.set(note.id, { x: 0.5 + 0.35 * Math.cos(a), y: 0.5 + 0.35 * Math.sin(a) });
  });
  const k = 0.75 / Math.sqrt(n);
  const steps = 300;
  for (let step = 0; step < steps; step++) {
    const move = new Map(ordered.map(note => [note.id, { x: 0, y: 0 }]));
    for (const a of ordered) for (const b of ordered) {
      if (a.id === b.id) continue;
      const pa = pos.get(a.id)!, pb = pos.get(b.id)!;
      const dx = pa.x - pb.x, dy = pa.y - pb.y;
      const d = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01);
      const f = (k * k) / d;
      const m = move.get(a.id)!;
      m.x += (dx / d) * f; m.y += (dy / d) * f;
    }
    for (const [a, b] of edges) {
      const pa = pos.get(a), pb = pos.get(b);
      if (!pa || !pb) continue;
      const dx = pa.x - pb.x, dy = pa.y - pb.y;
      const d = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01);
      const f = (d * d) / k;
      const ma = move.get(a)!, mb = move.get(b)!;
      ma.x -= (dx / d) * f; ma.y -= (dy / d) * f;
      mb.x += (dx / d) * f; mb.y += (dy / d) * f;
    }
    const t = 0.08 * (1 - step / steps) + 0.002;
    for (const note of ordered) {
      const m = move.get(note.id)!;
      const p = pos.get(note.id)!;
      m.x += (0.5 - p.x) * 0.6 * k; m.y += (0.5 - p.y) * 0.6 * k;
      const d = Math.max(Math.sqrt(m.x * m.x + m.y * m.y), 0.0001);
      pos.set(note.id, {
        x: Math.min(Math.max(p.x + (m.x / d) * Math.min(d, t), 0), 1),
        y: Math.min(Math.max(p.y + (m.y / d) * Math.min(d, t), 0), 1),
      });
    }
  }
  const xs = [...pos.values()].map(p => p.x), ys = [...pos.values()].map(p => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (const [id, p] of pos) pos.set(id, { x: x1 - x0 < 0.001 ? 0.5 : (p.x - x0) / (x1 - x0), y: y1 - y0 < 0.001 ? 0.5 : (p.y - y0) / (y1 - y0) });
  return pos;
}

// MARK: Markdown (stories/003 and 015)

export type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullet'; depth: number; text: string }
  | { kind: 'numbered'; depth: number; number: string; text: string }
  | { kind: 'task'; depth: number; done: boolean; text: string; line: number }
  | { kind: 'quote'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'rule' };

/** The note as blocks. A leading `# Title` that repeats the title is left out, and so is a closing line of bare links
 *  and tags, which Linked From and the tags already show (stories/003). Each task keeps its line in the Markdown. */
export function blocks(note: Pick<Note, 'title' | 'body'>): Block[] {
  let lines = note.body.split('\n').map((text, index) => ({ index, text }));
  while (lines.length && !trim(lines[0].text)) lines.shift();
  if (lines.length && same(lines[0].text, '# ' + note.title)) lines.shift();
  while (lines.length && !trim(lines[lines.length - 1].text)) lines.pop();
  if (lines.length) {
    const bare = lines[lines.length - 1].text.replace(/\[\[[^\]]*\]\]/g, '').replace(/#[\p{L}\p{N}_\-/]+/gu, '');
    if (!trim(bare)) lines = lines.slice(0, -1);
  }
  const out: Block[] = [];
  let i = 0;
  let match: RegExpMatchArray | null;
  while (i < lines.length) {
    const { index, text: raw } = lines[i];
    const line = trim(raw);
    const depth = Math.floor((raw.match(/^ */)?.[0].length ?? 0) / 2);
    if (line.startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !trim(lines[i].text).startsWith('```')) { code.push(lines[i].text); i++; }
      out.push({ kind: 'code', text: code.join('\n') });
    } else if (line.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && trim(lines[i].text).startsWith('|')) {
        const cells = trim(lines[i].text).replace(/^\|+|\|+$/g, '').split('|').map(trim);
        if (!cells.every(cell => /^[-: ]*$/.test(cell))) rows.push(cells);
        i++;
      }
      i--;
      out.push({ kind: 'table', rows });
    } else if (!line) {
      // A blank line ends a paragraph.
    } else if (line === '---' || line === '***') {
      out.push({ kind: 'rule' });
    } else if ((match = line.match(/^(#{1,6})\s+(.*)$/))) {
      out.push({ kind: 'heading', level: match[1].length, text: match[2] });
    } else if ((match = line.match(/^[-*+]\s+\[([ xX])\]\s*(.*)$/))) {
      out.push({ kind: 'task', depth, done: match[1] !== ' ', text: match[2], line: index });
    } else if ((match = line.match(/^[-*+]\s+(.*)$/))) {
      out.push({ kind: 'bullet', depth, text: match[1] });
    } else if ((match = line.match(/^(\d+\.)\s+(.*)$/))) {
      out.push({ kind: 'numbered', depth, number: match[1], text: match[2] });
    } else if (line.startsWith('>')) {
      out.push({ kind: 'quote', text: trim(line.slice(1)) });
    } else {
      const last = out[out.length - 1];
      if (last?.kind === 'paragraph' && i > 0 && trim(lines[i - 1].text)) last.text += '\n' + line;
      else out.push({ kind: 'paragraph', text: line });
    }
    i++;
  }
  return out;
}

/** A run of a line's inline Markdown: text, emphasis, code, a link to a note, a tag, or a web link. */
export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'strong' | 'em' | 'strike' | 'mark'; children: Inline[] }
  | { kind: 'code'; text: string }
  | { kind: 'note'; title: string; text: string }
  | { kind: 'tag'; tag: string; text: string }
  | { kind: 'web'; href: string; children: Inline[] };

const PAIRS: [string, 'strong' | 'strike' | 'mark'][] = [['**', 'strong'], ['__', 'strong'], ['~~', 'strike'], ['==', 'mark']];

/** A line's inline Markdown: **bold**, *italic*, ~~struck~~, ==highlighted==, `code`, [[links]], #tags and web links. */
export function inline(source: string): Inline[] {
  const out: Inline[] = [];
  let text = '';
  const flush = () => { if (text) { out.push({ kind: 'text', text }); text = ''; } };
  let i = 0;
  let match: RegExpMatchArray | null;
  while (i < source.length) {
    const rest = source.slice(i);
    const before = i === 0 ? ' ' : source[i - 1];
    if (rest[0] === '`' && rest.indexOf('`', 1) > 0) {
      const end = rest.indexOf('`', 1);
      flush(); out.push({ kind: 'code', text: rest.slice(1, end) }); i += end + 1; continue;
    }
    if ((match = rest.match(/^\[\[([^\]|#]+)(#[^\]|]*)?(\|([^\]]+))?\]\]/))) {
      const title = trim(match[1]);
      flush(); out.push({ kind: 'note', title, text: match[4] ?? title }); i += match[0].length; continue;
    }
    if ((match = rest.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)/))) {
      flush(); out.push({ kind: 'web', href: match[2], children: inline(match[1]) }); i += match[0].length; continue;
    }
    if (/\s/.test(before) && (match = rest.match(/^https?:\/\/\S+?(?=[.,;:!?)]*(\s|$))/))) {
      flush(); out.push({ kind: 'web', href: match[0], children: [{ kind: 'text', text: match[0] }] }); i += match[0].length; continue;
    }
    if (/\s/.test(before) && (match = rest.match(/^#([\p{L}\p{N}_\-/]+)/u)) && !isDigits(match[1])) {
      flush(); out.push({ kind: 'tag', tag: match[1].toLowerCase(), text: match[0] }); i += match[0].length; continue;
    }
    const pair = PAIRS.find(([mark]) => rest.startsWith(mark));
    if (pair) {
      const end = rest.indexOf(pair[0], 2);
      if (end > 2) { flush(); out.push({ kind: pair[1], children: inline(rest.slice(2, end)) }); i += end + 2; continue; }
    }
    if ((rest[0] === '*' || (rest[0] === '_' && !/[\p{L}\p{N}]/u.test(before))) && rest[1] && rest[1] !== ' ' && rest[1] !== rest[0]) {
      const end = rest.indexOf(rest[0], 1);
      if (end > 1 && rest[end - 1] !== ' ') { flush(); out.push({ kind: 'em', children: inline(rest.slice(1, end)) }); i += end + 1; continue; }
    }
    text += rest[0];
    i++;
  }
  flush();
  return out;
}
