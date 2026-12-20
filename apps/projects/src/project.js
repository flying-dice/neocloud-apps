/** Labels, glyphs and tones for the board, and pure helpers over the workspace records. */

export const statuses = { todo: 'To Do', doing: 'In Progress', done: 'Done' };
export const priorities = { high: 'High', medium: 'Medium', low: 'Low' };
export const types = { task: 'Task', bug: 'Bug', story: 'Story' };
export const tabs = ['Board', 'Issues', 'Pages'];

/** The card's lane glyphs: a dashed circle in gray (drawn by style.css: Framework7 Icons has none), a clock in the
 *  accent, a check in green. */
export const statusLook = {
  todo: { symbol: null, tone: 'gray' },
  doing: { symbol: 'clock', tone: 'tint' },
  done: { symbol: 'checkmark_circle', tone: 'green' },
};
/** Priority by shape and word, never by colour alone; High is also red. */
export const priorityLook = {
  high: { symbol: 'arrow_up', tone: 'red' },
  medium: { symbol: 'minus', tone: 'orange' },
  low: { symbol: 'arrow_down', tone: 'gray' },
};
export const typeLook = {
  task: { symbol: 'checkmark_square', tone: 'tint' },
  bug: { symbol: 'ant', tone: 'tint' },
  story: { symbol: 'bookmark', tone: 'tint' },
};

/**
 * Decision 001: a project's colour is assigned from a fixed rotation of eight, never chosen. The order follows the
 * approved card (Site refresh in the accent, Component library teal-green, Onboarding blue); style.css sets each
 * colour for the light and dark appearances.
 */
const colours = Array.from({ length: 8 }, (_, index) => `var(--pj-project-${index + 1})`);
const glyphs = ['square_grid_2x2', 'square_stack_3d_up', 'person_crop_square'];

export const projectColour = project => colours[(project.id - 1) % colours.length];
export const projectGlyph = project => glyphs[(project.id - 1) % glyphs.length];
export const projectTileGlyph = project => (projectGlyph(project) === 'square_grid_2x2' ? 'square_grid_2x2_fill' : projectGlyph(project));

const priorityOrder = Object.keys(priorities);
export const find = (records, id) => records.find(record => record.id === id);
export const date = value => (value ? new Date(value).toLocaleDateString() : '');
export const plural = (count, one, many = one + 's') => `${count} ${count === 1 ? one : many}`;

/** A lane's issues: highest priority first, then oldest. */
export function lane(issues, status) {
  return issues.filter(issue => issue.status === status)
    .sort((a, b) => priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority) || a.id - b.id);
}

export function issueLabel(issue) {
  return `${issue.key}, ${issue.title}, ${priorities[issue.priority]}, ${types[issue.type]}, ${statuses[issue.status]}`;
}

/** The page tree in reading order, each page with its depth, its trail of parents and its number of subpages. */
export function pageTree(pages) {
  const rows = [];
  (function branch(parent, parents) {
    for (const page of pages.filter(node => node.parent_id === parent)) {
      rows.push({ page, depth: parents.length, trail: parents.length ? [...parents, page.title].join(' › ') : '',
        children: pages.filter(node => node.parent_id === page.id).length });
      branch(page.id, [...parents, page.title]);
    }
  })(null, []);
  return rows;
}

/** A long name in a confirmation title keeps its start and its end. */
export function shortened(value) {
  const chars = Array.from(value);
  return chars.length <= 75 ? value : chars.slice(0, 37).join('') + '…' + chars.slice(-35).join('');
}

/** The field limits the server enforces, in characters. */
export const limits = { name: 60, key: 5, title: 200, description: 5000, pageTitle: 120, body: 20000 };
const limitNames = { body: 'Text', description: 'Description', name: 'A name', key: 'A key' };

export function oversized(values, fieldLimits) {
  for (const [name, limit] of Object.entries(fieldLimits)) {
    if (Array.from(values[name] ?? '').length > limit) return `${limitNames[name] ?? 'A title'} is at most ${limit} characters.`;
  }
  return '';
}
