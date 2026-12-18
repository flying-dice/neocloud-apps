// What the Agents window shows, from registry and chat data. No state and no requests.

/** The kinds of agent: their name, Framework7 Icons glyph and tone (the card: a purple cube, a blue globe, a teal
 *  terminal; Framework7 Icons has no terminal, so a program draws `greaterthan_square`, as in the launcher). */
export const KINDS = {
  remote: { title: 'Remote', symbol: 'globe', tone: 'blue' },
  container: { title: 'Container', symbol: 'cube', tone: 'purple' },
  program: { title: 'Program', symbol: 'greaterthan_square', tone: 'teal' },
};

export const kindOf = agent => KINDS[agent?.kind] || KINDS.remote;

/** A row's subtitle: the address of a remote agent, otherwise its kind (the card's "Container" and "Program"). */
export const subtitle = agent => (agent.kind === 'remote' ? agent.endpoint : kindOf(agent).title);

/** The agent row's accessible name: its name, kind and the address of a remote agent. */
export const rowLabel = agent => [agent.name, kindOf(agent).title, ...(agent.kind === 'remote' ? [agent.endpoint] : [])].join(', ');

/** The detail row the information sheet shows for an agent's kind. */
export function source(agent) {
  if (agent.kind === 'container') return ['Image', agent.image || 'None'];
  if (agent.kind === 'program') return ['Command', agent.command || 'None'];
  return ['Address', agent.endpoint];
}

/** The composer's placeholder: past 28 characters a name would wrap it, so it says "the agent" (story 009). */
export const placeholder = name => (Array.from(name).length <= 28 ? 'Message ' + name : 'Message the agent');

const DAY = 24 * 60 * 60 * 1000;
const midnight = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** When a chat was last used, as the card says it: Now, a time today, Yesterday, a weekday, then a date. */
export function ago(iso, now = new Date()) {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';
  const minutes = Math.floor((now - then) / 60000);
  if (minutes < 1) return 'Now';
  if (minutes < 60) return minutes + ' min';
  const days = Math.round((midnight(now) - midnight(then)) / DAY);
  if (days <= 0) return then.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Yesterday';
  if (days < 7) return then.toLocaleDateString('en-GB', { weekday: 'long' });
  return then.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** The transcript's rows: consecutive tool calls collapse into one (decision 010). The chat is with one agent, named in the
 *  bar, so no row names the sender. */
export function rows(items) {
  const out = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (item.kind === 'tool' && last?.kind === 'tools') last.tools.push(item.title);
    else if (item.kind === 'tool') out.push({ kind: 'tools', id: item.id, tools: [item.title] });
    else out.push(item);
  }
  return out;
}

/** A group of tools: "3 tools: Read a.md and 2 more"; one tool is just its title. */
export const toolSummary = tools => (tools.length === 1 ? tools[0] : `${tools.length} tools: ${tools[0]} and ${tools.length - 1} more`);

/** A request's options in the agent's order: the first that allows is filled, other allowing options gray, a refusal plain. */
export function optionStyle(options, option) {
  if (option.kind === 'reject') return 'plain';
  return options.find(entry => entry.kind !== 'reject') === option ? 'prominent' : 'gray';
}

/** What a request says once answered. */
export function answered(request) {
  if (request.chosen === 'stopped') return 'Stopped before you answered.';
  const option = request.options.find(entry => entry.id === request.chosen);
  return `You chose ${option?.label || request.chosen}.`;
}

export const pending = items => items.some(item => item.kind === 'permission' && !item.chosen);

// ---- Registration form (stories 002, 003, 020) ----

const graphemes = new Intl.Segmenter();
const count = text => [...graphemes.segment(text)].length;

/** Checks a registration as it is typed (decision 007). Returns errors by field; a container's environment rows are
 *  errors.env, by row number. */
export function validate(fields, initialEndpoint) {
  const { name, folder } = fields;
  const errors = {};
  if (count(name.trim()) > 80) errors.name = 'Use a name of 1 to 80 characters.';
  if (folder.trim() && !folder.trim().startsWith('/')) errors.folder = 'Use an absolute work folder, such as /.';
  if (fields.kind === 'container') return Object.assign(errors, validateContainer(fields));
  const value = fields.endpoint.trim();
  if (value) {
    let address;
    try { address = new URL(value); } catch { /* The field error below describes invalid URLs. */ }
    if (!address?.hostname || !/^wss?:\/\//.test(value)) {
      errors.endpoint = 'Use a WebSocket address, such as wss://agents.example.test/acp.';
    } else if (address.username || address.password || /[?#]/.test(value) || /^wss?:\/\/[^/]*@/.test(value)) {
      errors.endpoint = 'Use a public endpoint address without credentials, a query, or a fragment.';
    } else if (address.href !== initialEndpoint && (address.href.length > 2000 || count(value) > 2000)) {
      errors.endpoint = 'Use a WebSocket address of at most 2,000 characters after normalisation.';
    }
  }
  return errors;
}

// ---- Container agents (stories 004, 015, 016) ----

export const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
export const ENV_VALUE_MAX = 2000;
export const newRow = () => ({ name: '', mode: 'value', value: '', secret: null });
/** A keychain item as one string, for the picker's option value. */
export const secretKey = secret => (secret ? secret.service + '\u001f' + secret.account : '');
export const secretLabel = secret => secret.service + ' · ' + secret.account;

/** Checks a container's skills folder and environment rows. A blank name or an unchosen secret only blocks Save. */
function validateContainer({ skillsDir, env }) {
  const errors = {};
  if (skillsDir.trim() && !skillsDir.trim().startsWith('/')) errors.skillsDir = 'Use an absolute skills folder, such as /root/.claude/skills.';
  const rows = {};
  env.forEach((row, index) => {
    const name = row.name.trim();
    if (name && !ENV_NAME.test(name)) rows[index] = 'Use letters, digits and underscores, not starting with a digit, up to 64.';
    else if (name && env.some((other, at) => at < index && other.name.trim() === name)) rows[index] = 'This name is already used.';
    else if (row.mode === 'value' && count(row.value) > ENV_VALUE_MAX) rows[index] = 'Use a value of at most 2,000 characters.';
  });
  if (Object.keys(rows).length) errors.env = rows;
  return errors;
}

/** What a container needs before it can be saved, beyond having no errors. */
export const containerReady = ({ image, command, env }) => !!image.trim() && !!command.trim()
  && env.every(row => row.name.trim() && (row.mode === 'value' || row.secret));

/** The registry's body for a container agent. */
export const containerBody = fields => ({
  kind: 'container', name: fields.name, folder: fields.folder, image: fields.image.trim(), command: fields.command.trim(),
  skills_dir: fields.skillsDir.trim(),
  env: fields.env.map(row => (row.mode === 'secret'
    ? { name: row.name.trim(), secret: { service: row.secret.service, account: row.secret.account } }
    : { name: row.name.trim(), value: row.value })),
  skills: [...fields.skills], picture: fields.picture,
});

/** The editor's fields for an agent of a kind (or a new one), as plain data. */
export function fieldsFor(kind, agent) {
  const common = { kind, name: agent?.name ?? '', folder: agent?.folder ?? (kind === 'container' ? '/workspace' : '/'), picture: agent?.picture || '' };
  if (kind !== 'container') return { ...common, endpoint: agent?.endpoint ?? '' };
  return {
    ...common, image: agent?.image ?? '', command: agent?.command ?? '', skillsDir: agent?.skills_dir ?? '/root/.claude/skills',
    env: (agent?.env ?? []).map(entry => (entry.secret
      ? { name: entry.name, mode: 'secret', value: '', secret: { ...entry.secret } }
      : { name: entry.name, mode: 'value', value: entry.value ?? '', secret: null })),
    skills: [...(agent?.skills ?? [])],
  };
}

export const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.id - b.id;

// ---- Pictures (story 002) ----

/** What a picture may be. SVG is refused: it can carry script, and the registry only stores raster images. */
export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const pictureIssue = file => (PICTURE_TYPES.includes(file.type) ? '' : 'Choose a PNG, JPEG or WebP picture.');

/** The chosen file as the registry stores it: cropped to a centred square and scaled to 128 px, as a small PNG data URL.
 *  One that is still over 60,000 characters (the registry's limit) is scaled down until it fits. */
export async function readPicture(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    for (const size of [128, 96, 64, 32]) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
      const url = canvas.toDataURL('image/png');
      if (url.length <= 60000) return url;
    }
    throw new Error('The picture is too detailed to store.');
  } finally {
    bitmap.close();
  }
}
