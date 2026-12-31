// What Chats shows, from the backend's data (app/main.luau): the kinds of assistant, the filters, previews and times.
// No state and no requests.
import { plainText } from '@neocloud/kit/patterns/markdown.js';
import type { Assistant, AssistantKind, Chat, ChatItem, Effort, Filter, FilterId, Mode, Providers, TranscriptRow } from './types.ts';

export interface KindInfo { title: string; symbol: string; tint: string; how: string }
export const KINDS: Record<AssistantKind, KindInfo> = {
  remote: { title: 'Remote', symbol: 'globe', tint: 'systemBlue', how: 'Connects to an assistant already running elsewhere.' },
  container: { title: 'Container', symbol: 'shippingbox', tint: 'systemPurple', how: 'Runs the assistant in a container on this node.' },
  program: { title: 'Program', symbol: 'apple.terminal', tint: 'systemTeal', how: 'Runs a program on this node.' },
};
/** Why an assistant can't chat on this node, or null when it can. Only a container assistant chats today, and only when
 *  the node says that it supports them. */
export function unavailable(assistant: Assistant | undefined, providers: Providers = {}): string | null {
  if (!assistant) return 'This assistant was removed.';
  const provider = providers[assistant.kind];
  if (provider?.supported !== true) return provider?.reason || 'This assistant can’t chat on this node.';
  if (assistant.kind !== 'container') return 'Only a container assistant can chat on this node.';
  return null;
}

/** Messages' first column, for chats with assistants. */
export const FILTERS: Filter[] = [
  { id: 'all', title: 'All Chats', symbol: 'bubble.left.and.bubble.right', group: 0, matches: c => !c.archived && !c.deleted },
  { id: 'working', title: 'Working', symbol: 'arrow.triangle.2.circlepath', group: 0, matches: c => c.working && !c.deleted },
  { id: 'waiting', title: 'Waiting for You', symbol: 'hand.raised', group: 0, matches: c => waiting(c) && !c.deleted },
  { id: 'unread', title: 'Unread', symbol: 'message.badge', group: 0, matches: c => c.unread && !c.deleted },
  { id: 'archived', title: 'Archived', symbol: 'archivebox', group: 1, matches: c => c.archived && !c.deleted },
  { id: 'deleted', title: 'Recently Deleted', symbol: 'trash', group: 2, matches: c => c.deleted },
];
/** A filter by id: every FilterId has one. */
export const filterById = (id: FilterId): Filter => FILTERS.find(filter => filter.id === id)!;

export const EFFORTS: Effort[] = ['Low', 'Medium', 'High'];
export const MODES: Mode[] = ['Ask', 'Accept Edits', 'Auto', 'Plan'];

/** Everyone in a chat: its assistant, then the others in a group. */
export const members = (chat: Chat): number[] => [chat.agent, ...(chat.members ?? [])];
export const isGroup = (chat: Chat): boolean => (chat.members ?? []).length > 0;
/** Who said an item: the assistant it names, else the chat's own. */
export const sender = (chat: Chat, item: TranscriptRow): number => ('from' in item ? item.from : undefined) ?? chat.agent;
/** A group's name when it has none of its own: "A & B", "A, B & C" (Messages). */
export const joinNames = (names: string[]): string => names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names[0] ?? '';
export const waiting = (chat: Chat): boolean => (chat.items ?? []).some(item => item.kind === 'permission' && !item.chosen);

/** The latest words in a chat, as plain text, for its row's preview (an assistant writes Markdown). In a group the
 *  speaker's name comes first. */
export function preview(chat: Chat, nameOf: (id: number) => string = () => ''): string {
  for (const item of [...(chat.items ?? [])].reverse()) {
    if (item.kind === 'user') return item.text;
    if (item.kind === 'agent' && item.text) return (isGroup(chat) ? nameOf(sender(chat, item)) + ': ' : '') + plainText(item.text);
    if (item.kind === 'permission' && !item.chosen) return item.title;
  }
  return chat.working ? 'Working…' : '';
}

/** The transcript's rows: consecutive tool calls collapse into one line. */
export function rows(items: ChatItem[] = []): TranscriptRow[] {
  const out: TranscriptRow[] = [];
  for (const item of items) {
    const last = out.at(-1);
    // Only the same speaker's tools join one line.
    if (item.kind === 'tool' && last?.kind === 'tools' && last.from === item.from) last.tools.push(item.title);
    else if (item.kind === 'tool') out.push({ kind: 'tools', id: item.id, tools: [item.title], at: item.at, from: item.from });
    else out.push(item);
  }
  return out;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
/** The list's time: now, today's time, Yesterday, a weekday this week, else the date (Messages). */
export function listTime(iso: string): string {
  const date = new Date(iso), now = new Date();
  if (Number.isNaN(date.getTime())) return '';
  // The prototype's ago(): minutes for the last hour, then the time today, Yesterday, then the date.
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  if (sameDay(date, now)) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'Yesterday';
  return date.toLocaleDateString();
}

/** The line above a run of messages: the day, then the time (Messages' "**Today** 15:43"). */
export interface Stamp { day: string; time: string }
export function stamp(iso: string): Stamp {
  const date = new Date(iso), now = new Date();
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const day = sameDay(date, now) ? 'Today' : sameDay(date, yesterday) ? 'Yesterday'
    : now.getTime() - date.getTime() < 7 * 86_400_000 ? date.toLocaleDateString([], { weekday: 'long' }) : date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  return { day, time };
}

/** A slash command an assistant offers in its composer. */
export interface Command { name: string; detail: string }
/** Commands an assistant offers in its composer: a slash command per skill it has. */
export const commandsOf = (assistant: Assistant | undefined): Command[] =>
  (assistant?.skills ?? []).map(skill => ({ name: '/' + skill, detail: 'Use the ' + skill + ' skill' }));
