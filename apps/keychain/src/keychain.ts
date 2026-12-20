// Keychain's rules, with no DOM: the items' order, the places, search, the add form's refusals and the sentences the
// person reads. As the prototype's model (requirements/prototype/Sources/Model.swift), which -selftest checks.

/** One item the node keeps: a service and an account. Its password stays in the keychain until the person asks. */
export interface Item {
  /** The app's own handle for the row, stable while the window is open (the backend knows items by service and account). */
  id: number;
  service: string;
  account: string;
}

/** A place (story 002): every item, or one account's. */
export type Scope = { kind: 'all' } | { kind: 'account'; name: string };
export const ALL: Scope = { kind: 'all' };

/** Opening the keychain (story 014). */
export type Phase = { kind: 'opening' } | { kind: 'ready' } | { kind: 'unavailable'; reason: string } | { kind: 'failed' };

/** The open item's password (story 004). */
export type Reveal = { kind: 'hidden' } | { kind: 'asking' } | { kind: 'shown'; password: string } | { kind: 'refused'; why: string };

/** The New Item form (stories 006–008). */
export interface Draft { service: string; account: string; password: string }
export const emptyDraft = (): Draft => ({ service: '', account: '', password: '' });
export const isEmptyDraft = (draft: Draft) => !draft.service && !draft.account && !draft.password;
/** Add is possible once service and account have something besides spaces. */
export const canAdd = (draft: Draft) => !!draft.service.trim() && !!draft.account.trim();

/** The sentences the person reads: one per refusal, each with a next step. */
export const WORDS = {
  duplicate: 'This item is here already.',
  missing: 'The keychain has no password for this service and account. Type one to keep it.',
  held: 'The keychain already has a password for this service and account. Leave the password empty to list it here.',
  locked: 'The keychain is locked or said no. Unlock it, then try again.',
  gone: 'The keychain no longer has this password. Delete the item, then add it again if you still need it.',
  notText: 'This password isn’t text, so it can’t be shown.',
  noAnswer: 'The node didn’t answer. Try again.',
  deleteRefused: 'The keychain didn’t delete this item. Unlock it, then try again.',
  addFooter: 'Leave the password empty for an item the keychain already has.',
  asking: 'Asking the keychain…',
  mayAsk: 'It may ask you to allow this.',
} as const;

export const LIMITS = { field: 200, password: 4000 };
export const countLabel = (n: number) => (n === 1 ? '1 Item' : `${n} Items`);
export const scopeTitle = (scope: Scope | null) => (scope?.kind === 'account' ? scope.name : 'All Items');

// Names compare as Finder and Passwords sort them: case ignored, digit runs as numbers (host2 before host10).
const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const length = (text: string) => [...graphemes.segment(text)].length;

export const sorted = (items: Item[]) =>
  [...items].sort((a, b) => names.compare(a.service, b.service) || names.compare(a.account, b.account));

/** The same service (any case) and account: the keychain holds at most one password for them. */
export const sameItem = (a: { service: string; account: string }, b: { service: string; account: string }) =>
  a.service.toLowerCase() === b.service.toLowerCase() && a.account === b.account;

/** Each account in use with how many items it holds, in name order. */
export function accounts(items: Item[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.account, (counts.get(item.account) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => names.compare(a.name, b.name));
}

export const inScope = (item: Item, scope: Scope | null) => scope?.kind !== 'account' || item.account === scope.name;

/** The search finds a service or account containing the text, ignoring case and accents. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
export function matches(item: Item, query: string): boolean {
  const text = fold(query.trim());
  return !text || fold(item.service).includes(text) || fold(item.account).includes(text);
}

/** The first refusal the form can tell before asking the keychain, or ''. */
export function refusal(draft: Draft, items: Item[]): string {
  const service = draft.service.trim(), account = draft.account.trim();
  if (length(service) > LIMITS.field) return `Use ${LIMITS.field} characters or fewer for the service.`;
  if (length(account) > LIMITS.field) return `Use ${LIMITS.field} characters or fewer for the account.`;
  if (length(draft.password) > LIMITS.password) return `Use ${LIMITS.password.toLocaleString('en')} characters or fewer for the password.`;
  if (items.some(item => sameItem(item, { service, account }))) return WORDS.duplicate;
  return '';
}

/** A service's tile, as Passwords draws a site with no icon: its first letter. */
export const initial = (service: string) => ([...graphemes.segment(service)][0]?.segment ?? '?').toLocaleUpperCase();
