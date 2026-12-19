// What an assistant is, as the registry stores it (apps/chats/app/main.luau): its kinds, the fields each needs, and
// name helpers. No state and no requests.

/** The kinds of assistant. Symbols are the kit's bundled SF Symbols (a container is a stack of layers). Program is
 *  listed, but this node has no runner for it, so it can't be registered. */
export const KINDS = {
  remote: { id: 'remote', title: 'Remote', symbol: 'globe', how: 'Connects to an assistant already running elsewhere.' },
  container: { id: 'container', title: 'Container', symbol: 'square.stack.3d.up', how: 'Runs the assistant in a container on this node.' },
  program: { id: 'program', title: 'Program', symbol: 'apple.terminal', how: 'Runs a program on this node.' },
};
export const KIND_IDS = Object.keys(KINDS);
export const REGISTERABLE = ['remote', 'container'];

/** Why an assistant can't chat on this node, or null: only a container assistant can (no WebSocket client for a
 *  remote one; no runner for a program). */
export function chatBlocker(assistant, providers = {}) {
  if (assistant.kind === 'container') return null;
  if (providers[assistant.kind]?.supported === false) return providers[assistant.kind].reason;
  return 'Only a container assistant can chat on this node.';
}

/** A Keychain item as one line: "github · deploy-token". */
export const secretLabel = secret => `${secret.service} · ${secret.account}`;
/** The environment variable a newly chosen secret is given: GITHUB_DEPLOY_TOKEN. */
export const envName = secret => `${secret.service}_${secret.account}`.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'SECRET';

/** An empty assistant for New Assistant. */
export const blankAssistant = (kind = 'container') =>
  ({ id: null, kind, name: '', endpoint: '', image: '', command: '', folder: '', env: [], skills: [], picture: '', notes: '' });

/** The name and the fields the kind needs are filled in. */
export function isComplete(assistant) {
  if (!assistant.name.trim()) return false;
  if (assistant.kind === 'remote') return /^wss?:\/\/\S+/.test(assistant.endpoint.trim());
  if (assistant.kind === 'container') return !!assistant.image && !!assistant.command.trim();
  return false;
}

/** What the registry is sent for an assistant. */
export function body(assistant) {
  const common = { kind: assistant.kind, name: assistant.name.trim(), folder: assistant.folder.trim() || '/', picture: assistant.picture || '', notes: assistant.notes ?? '' };
  if (assistant.kind === 'remote') return { ...common, endpoint: assistant.endpoint.trim() };
  return { ...common, image: assistant.image, command: assistant.command.trim(), skills_dir: assistant.skills_dir || '', env: assistant.env, skills: assistant.skills };
}

export const letter = name => (/^[a-z]/i.test(name.trim()) ? name.trim()[0].toUpperCase() : '#');
export const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
export function nameParts(name) {
  const words = name.trim().split(/\s+/);
  const last = words.pop() ?? '';
  return words.length ? [{ text: words.join(' ') }, { text: last, bold: true }] : [{ text: last, bold: true }];
}
export const inScope = (assistants, scope) =>
  assistants.filter(assistant => scope === 'all' || assistant.kind === scope).sort(byName);
export const scopeTitle = scope => (scope === 'all' ? 'All Assistants' : KINDS[scope].title);
