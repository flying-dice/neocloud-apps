/** Pure Keychain rules: identity, order, counts, search and the add form's sentences (stories 001-003, 006). */

const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export const LIMIT = 200;
export const PASSWORD_LIMIT = 4000;

/** An item is its trimmed service and account; the list never holds a password (decision 003). */
export function normalize(record) {
  if (!record || typeof record.service !== 'string' || typeof record.account !== 'string') {
    throw new Error('The keychain returned an invalid item');
  }
  return { service: record.service, account: record.account };
}

export const key = item => JSON.stringify([item.service, item.account]);

/** By service, then account, ignoring case, digit runs as numbers. */
export const compare = (a, b) => names.compare(a.service, b.service) || names.compare(a.account, b.account);

export const countLabel = count => count === 1 ? '1 item' : count + ' items';

/** Each account in use with its item count, in name order (decision 009). */
export function accounts(items) {
  const counts = new Map();
  for (const item of items) counts.set(item.account, (counts.get(item.account) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => names.compare(a.name, b.name));
}

export function matches(item, query) {
  const text = query.trim().toLocaleLowerCase();
  return !text || item.service.toLocaleLowerCase().includes(text) || item.account.toLocaleLowerCase().includes(text);
}

const length = text => [...graphemes.segment(text)].length;

/** The one sentence under the add form's fields, or '' when the item can be added. */
export function refusal({ service, account, password }, items) {
  if (length(service.trim()) > LIMIT) return 'Use 200 characters or fewer for the service.';
  if (length(account.trim()) > LIMIT) return 'Use 200 characters or fewer for the account.';
  if (length(password) > PASSWORD_LIMIT) return 'Use 4,000 characters or fewer for the password.';
  const wanted = key({ service: service.trim(), account: account.trim() });
  if (items.some(item => key(item) === wanted)) return 'This item is here already.';
  return '';
}
