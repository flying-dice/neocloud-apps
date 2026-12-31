// What an assistant is, as the registry stores it (apps/chats/app/main.luau): its kinds, the fields each needs, and
// name helpers. No state and no requests.
import type { Assistant, AssistantKind, Draft, EnvEntry, Providers, Scope, SecretRef } from './types.ts';

export interface KindInfo { id: AssistantKind; title: string; symbol: string; how: string }

/** The kinds of assistant. Symbols are the kit's bundled SF Symbols (a container is a stack of layers). Program is
 *  listed, but this node has no runner for it, so it can't be registered. */
export const KINDS: Record<AssistantKind, KindInfo> = {
  remote: { id: 'remote', title: 'Remote', symbol: 'globe', how: 'Connects to an assistant already running elsewhere.' },
  container: { id: 'container', title: 'Container', symbol: 'square.stack.3d.up', how: 'Runs the assistant in a container on this node.' },
  program: { id: 'program', title: 'Program', symbol: 'apple.terminal', how: 'Runs a program on this node.' },
};
export const KIND_IDS = Object.keys(KINDS) as AssistantKind[];
export const REGISTERABLE: AssistantKind[] = ['remote', 'container'];

/** Why an assistant can't chat on this node, or null when it can: what Chats says about its kind, and otherwise only a
 *  container assistant can (no WebSocket client for a remote one; no runner for a program). */
export function chatBlocker(assistant: Assistant, providers: Providers = {}): string | null {
  const provider = providers[assistant.kind];
  if (provider?.supported === false) return provider.reason ?? 'This assistant can’t chat on this node.';
  return assistant.kind === 'container' ? null : 'Only a container assistant can chat on this node.';
}

/** An environment variable that names a Keychain item. */
export type SecretEntry = EnvEntry & { secret: SecretRef };
export const isSecret = (entry: EnvEntry): entry is SecretEntry => !!entry.secret;

/** A Keychain item as one line: "github · deploy-token". */
export const secretLabel = (secret: SecretRef): string => `${secret.service} · ${secret.account}`;
/** The environment variable a newly chosen secret is given: GITHUB_DEPLOY_TOKEN. */
export const envName = (secret: SecretRef): string => `${secret.service}_${secret.account}`.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'SECRET';

/** An empty assistant for New Assistant. */
export const blankAssistant = (kind: AssistantKind = 'container'): Draft =>
  ({ id: null, kind, name: '', endpoint: '', image: '', command: '', folder: '', env: [], skills: [], picture: '', notes: '' });

/** The name and the fields the kind needs are filled in. */
export function isComplete(assistant: Draft): boolean {
  if (!assistant.name.trim()) return false;
  // A container assistant's endpoint is null, so a draft switched to Remote may have none yet.
  if (assistant.kind === 'remote') return /^wss?:\/\/\S+/.test((assistant.endpoint ?? '').trim());
  if (assistant.kind === 'container') return !!assistant.image && !!assistant.command.trim();
  return false;
}

/** What the registry is sent for an assistant. */
export type RegistryBody =
  { kind: AssistantKind; name: string; folder: string; picture: string; notes: string }
  & ({ endpoint: string } | { image: string; command: string; skills_dir: string; env: EnvEntry[]; skills: string[] });
export function body(assistant: Draft): RegistryBody {
  const common = { kind: assistant.kind, name: assistant.name.trim(), folder: assistant.folder.trim() || '/', picture: assistant.picture || '', notes: assistant.notes ?? '' };
  if (assistant.kind === 'remote') return { ...common, endpoint: (assistant.endpoint ?? '').trim() };
  return { ...common, image: assistant.image, command: assistant.command.trim(), skills_dir: assistant.skills_dir || '', env: assistant.env, skills: assistant.skills };
}

export const letter = (name: string): string => (/^[a-z]/i.test(name.trim()) ? name.trim()[0].toUpperCase() : '#');
export const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
/** A name's words for the list, the last one bold (Contacts). */
export interface NamePart { text: string; bold?: boolean }
export function nameParts(name: string): NamePart[] {
  const words = name.trim().split(/\s+/);
  const last = words.pop() ?? '';
  return words.length ? [{ text: words.join(' ') }, { text: last, bold: true }] : [{ text: last, bold: true }];
}
export const inScope = (assistants: Assistant[], scope: Scope): Assistant[] =>
  assistants.filter(assistant => scope === 'all' || assistant.kind === scope).sort(byName);
export const scopeTitle = (scope: Scope): string => (scope === 'all' ? 'All Assistants' : KINDS[scope].title);
