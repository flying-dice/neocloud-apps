// The rules of skills, files and the names and paths they take, as the prototype's model has them
// (requirements/prototype/Sources/Model.swift). Plain functions of the backend's records: no DOM, no state.
import type { Place, Skill, SkillFile, SkillSummary } from './types.ts';

const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });
/** How many characters a person sees in the text (a flag or an accented letter is one). */
export const characters = (text: string): number => { let n = 0; for (const _ of graphemes.segment(text)) n++; return n; };
const number = (n: number): string => n.toLocaleString('en-GB');
/** "1 skill", "6 skills". */
export const counted = (n: number, word: string): string => `${number(n)} ${word}${n === 1 ? '' : 's'}`;
/** Names in the order Finder and Files sort them: ignoring case, numbers by value. */
export const byName = (a: string, b: string): number => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });

export const MAIN = 'SKILL.md';
export const isMain = (file: { path: string }): boolean => file.path === MAIN;
export const isMarkdown = (file: { path: string }): boolean => /\.(md|markdown)$/i.test(file.path);
/** The lines a text holds (a final newline ends the last line; it doesn't start another). */
export const lineCount = (text: string): number => (text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0);
/** What a file's row says it holds: its kind and length, as Files lists a document's kind and size. */
export const fileSummary = (file: SkillFile): string =>
  `${isMain(file) ? 'Instructions' : isMarkdown(file) ? 'Markdown' : 'Text'} · ${counted(lineCount(file.text), 'line')}`;
/** The editor's foot: the text's lines and characters. */
export const sizeLine = (text: string): string => `${counted(lineCount(text), 'line')} · ${counted(characters(text), 'character')}`;

/** SKILL.md first, then the rest by path. */
export const orderedFiles = (skill: Skill): SkillFile[] =>
  [...skill.files].sort((a, b) => (isMain(b) ? 1 : 0) - (isMain(a) ? 1 : 0) || byName(a.path, b.path));
export const mainFile = (skill: Skill | null): SkillFile | undefined => skill?.files.find(isMain);

/**
 * The text after SKILL.md's front matter (the lines between two `---` at its top): what Preview renders. As `split` and
 * `read` in app/frontmatter.luau: the closing `---` starts its line, because an indented one is a line of a text under
 * `|` or `>`. The spaces are those of Luau's `%s`, which are fewer than those of `\s` and `trim()`.
 */
export function withoutFrontMatter(text: string): string {
  const lines = text.split('\n');
  if (!/^[ \t\v\f\r]*---[ \t\v\f\r]*$/.test(lines[0])) return text;
  const end = lines.findIndex((line, index) => index > 0 && /^---[ \t]*\r?$/.test(line));
  if (end < 0) return text;
  return lines.slice(end + 1).join('\n').replace(/^[ \t\v\f\r\n]*\n/, '');
}

const title = (key: string): string => key.charAt(0).toUpperCase() + key.slice(1);
const shown = (value: unknown): string => (typeof value === 'string' ? value : Array.isArray(value) ? value.join(', ') : JSON.stringify(value));
/** The skill's details, as label and value: its name, its version, any other field of its front matter, its tags. */
export function details(skill: Skill): { label: string; value: string }[] {
  const meta = skill.metadata;
  const fields = Object.entries(meta?.fields ?? {}).filter(([key]) => !['name', 'description', 'version', 'tags'].includes(key))
    .sort(([a], [b]) => byName(a, b));
  return [
    { label: 'Name', value: skill.name },
    ...(meta?.version ? [{ label: 'Version', value: meta.version }] : []),
    ...fields.map(([key, value]) => ({ label: title(key), value: shown(value) })),
    ...(meta?.tags.length ? [{ label: 'Tags', value: [...meta.tags].sort(byName).join(', ') }] : []),
  ];
}

// ---- The list ----

export const placeTitle = (place: Place | null): string => (place?.kind === 'tag' ? place.tag : 'All Skills');
export const samePlace = (a: Place | null, b: Place | null): boolean =>
  !!a && !!b && a.kind === b.kind && (a.kind === 'all' || a.tag === (b as { tag: string }).tag);
export const inPlace = (skill: SkillSummary, place: Place | null): boolean => place?.kind !== 'tag' || skill.tags.includes(place.tag);
/** The place's skills whose name or description holds the search, ignoring case, by name. */
export function visibleSkills(skills: SkillSummary[], place: Place | null, query: string): SkillSummary[] {
  const needle = query.trim().toLocaleLowerCase();
  return skills.filter(skill => inPlace(skill, place)
    && (!needle || skill.name.toLocaleLowerCase().includes(needle) || skill.description.toLocaleLowerCase().includes(needle)))
    .sort((a, b) => byName(a.name, b.name));
}
/** Each tag in use, by name, with how many skills carry it. */
export function tagCounts(skills: SkillSummary[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const skill of skills) for (const tag of new Set(skill.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => byName(a, b)).map(([tag, count]) => ({ tag, count }));
}

// ---- What a name, a path and a text must be: each refusal one sentence, with the rule and an example ----

export const NAME_RULE = 'Use up to 64 letters, digits, dots, underscores or hyphens, starting with a letter or digit, like release-check.';
export const NAME_HELP = 'Agents ask for a skill by its name: letters, digits, dots, underscores and hyphens, like release-check.';
export const DESCRIPTION_HELP = 'Optional. Tells agents when to use the skill.';

export function nameError(name: string, taken: string[]): string | null {
  if (!name) return null;
  if (name.length > 64 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) return NAME_RULE;
  if (taken.some(other => other.toLowerCase() === name.toLowerCase())) return `A skill named “${name}” already exists.`;
  return null;
}
export const descriptionError = (text: string): string | null =>
  characters(text) > 1000 ? `Use at most 1,000 characters; this has ${number(characters(text))}.` : null;
export function pathError(path: string, taken: string[]): string | null {
  if (!path) return null;
  const parts = path.split('/');
  if (path.startsWith('/') || parts.includes('..')) return 'Use a path inside the skill, without “..”, like notes/checks.md.';
  if (path.toLowerCase() === MAIN.toLowerCase()) return 'Every skill has its SKILL.md already; choose another name, like notes/checks.md.';
  if (characters(path) > 500) return 'Use a path of at most 500 characters.';
  // eslint-disable-next-line no-control-regex
  if (parts.some(part => part === '' || part === '.') || /[\\:\u0000-\u001f\u007f]/.test(path))
    return 'Use folder and file names joined by /, without “.”, “\\” or “:”, like notes/checks.md.';
  if (taken.includes(path)) return `This skill already has a file at “${path}”.`;
  return null;
}
export function textError(text: string, main: boolean): string | null {
  if (characters(text) > 200_000) return 'Over 200,000 characters. Shorten it to save.';
  if (main && !text.trim()) return 'SKILL.md can’t be blank.';
  return null;
}
