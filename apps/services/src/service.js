const unavailable = 'Not Available';

export function normalize(record) {
  if (typeof record.unit !== 'string' || typeof record.ok !== 'boolean') {
    throw new Error('The provider returned an invalid service record');
  }
  return record;
}

export function state(record) {
  if (!record.ok) return 'Unknown';
  if (record.sub === 'paused' || record.sub === 'pause-pending') return 'Paused';
  return {
    active: 'Running',
    activating: 'Starting',
    deactivating: 'Stopping',
    failed: 'Failed',
    inactive: 'Stopped',
  }[record.active] || 'Unknown';
}

/** The approved card's tone, pill glyph and tile glyph for each state, in Framework7 Icons. */
const looks = {
  Running: ['green', 'play_circle_fill', 'play_circle'],
  Starting: ['green', 'ellipsis_circle_fill', 'gear_alt'],
  Stopping: ['orange', 'ellipsis_circle_fill', 'gear_alt'],
  Paused: ['orange', 'pause_circle_fill', 'pause_circle'],
  Failed: ['red', 'exclamationmark_triangle_fill', 'exclamationmark_triangle'],
  Stopped: ['gray', 'stop_circle_fill', 'stop_circle'],
  Unknown: ['gray', 'question_circle_fill', 'exclamationmark_triangle'],
};

/** A reading may name its own tile glyph as an SF Symbol. Framework7 Icons draw a ligature's name as text when it has no
 *  glyph, so only these names are drawn: the nearest Framework7 Icon for each symbol the approved card's services use. */
const symbols = {
  archivebox: 'archivebox',
  'point.3.connected.trianglepath.dotted': 'flowchart',
  externaldrive: 'floppy_disk',
  magnifyingglass: 'search',
  envelope: 'envelope',
  macwindow: 'macwindow',
  gearshape: 'gear_alt',
  desktopcomputer: 'desktopcomputer',
};

export function look(record) {
  const [tone, badge, symbol] = looks[state(record)];
  return { tone, badge, symbol: Object.hasOwn(symbols, record.symbol) ? symbols[record.symbol] : symbol };
}

/** Starting, running and paused services are up: their toggle stops them. */
export function isUp(record) {
  return ['Running', 'Starting', 'Paused'].includes(state(record));
}

export function automatic(record) {
  return record.ok && ['enabled', 'enabled-runtime', 'auto'].includes(record.enabled);
}

export function detailLine(record) {
  if (!record.ok) return record.error || 'The service manager could not read this service.';
  if (record.detail) return record.detail;
  const parts = [record.sub, record.main_pid > 0 ? 'PID ' + record.main_pid : null,
    typeof record.exit_code === 'number' && record.exit_code !== 0 ? 'Exit code ' + record.exit_code : null];
  return parts.filter(Boolean).join(' · ') || unavailable;
}

export function autoLabel(record) {
  if (automatic(record)) return 'Starts automatically';
  if (record.enabled === 'manual') return 'Starts manually';
  if (record.enabled === 'disabled') return 'Automatic start disabled';
  return record.enabled ? 'Start mode: ' + record.enabled : 'Start mode unavailable';
}

export const restartPolicies = [['never', 'Never'], ['on-failure', 'On Failure'], ['always', 'Always']];

export function restartLabel(record) {
  return new Map(restartPolicies).get(record.restart_policy) || unavailable;
}

export function startAutomatically(record) {
  if (automatic(record)) return 'Yes';
  return ['manual', 'disabled'].includes(record.enabled) ? 'No' : record.enabled || unavailable;
}

const lines = (value, empty, separator) => Array.isArray(value) ? (value.length ? value.join(separator) : empty) : unavailable;
const text = value => typeof value === 'string' && value ? value : unavailable;

/** Definition fields absent from the reading say Not Available. */
export function definition(record) {
  return [
    ['Program', text(record.program), true],
    ['Arguments', lines(record.arguments, 'None', ' '), Array.isArray(record.arguments) && record.arguments.length > 0],
    ['Working Directory', text(record.working_directory), !!record.working_directory],
    ['Environment', lines(record.environment, 'None', '\n'), Array.isArray(record.environment) && record.environment.length > 0],
    ['Runs As', text(record.user)],
    ['Defined In', text(record.defined_in), !!record.defined_in],
  ].map(([name, value, mono = false]) => [name, value, mono && value !== unavailable]);
}

export function description(record) {
  return record.description === '' ? 'None' : record.description || unavailable;
}
