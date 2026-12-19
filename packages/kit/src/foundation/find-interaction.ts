/**
 * NCFindInteraction (NCFindInteraction.h) with NCFindSession / NCTextSearching: find (and replace) over a text. The
 * interaction presents a find navigator (the bar's UI); the session owns the query, options, results and the highlighted
 * result. `NCPlainTextSearching` supplies the search over a string; a text view would adopt NCTextSearching the same way.
 * The find bar's visuals are not built: no UIKit probe exists for it (logged gap on the card).
 */
export type NCTextSearchMatchMethod = 'contains' | 'startsWith' | 'fullWord';

export interface NCTextSearchOptions { wordMatchMethod: NCTextSearchMatchMethod; caseSensitive: boolean }
export interface NCFindTextRange { location: number; length: number }

export interface NCTextSearching {
  performTextSearch(query: string, options: NCTextSearchOptions): NCFindTextRange[];
  replace(range: NCFindTextRange, text: string): void;
}

export class NCPlainTextSearching implements NCTextSearching {
  constructor(public text: string) {}
  performTextSearch(query: string, options: NCTextSearchOptions): NCFindTextRange[] {
    if (!query) return [];
    const hay = options.caseSensitive ? this.text : this.text.toLowerCase();
    const q = options.caseSensitive ? query : query.toLowerCase();
    const word = /[\p{L}\p{N}_]/u;
    const out: NCFindTextRange[] = [];
    for (let at = hay.indexOf(q); at !== -1; at = hay.indexOf(q, at + Math.max(1, q.length))) {
      const before = at > 0 && word.test(hay[at - 1]), after = at + q.length < hay.length && word.test(hay[at + q.length]);
      if (options.wordMatchMethod === 'startsWith' && before) continue;
      if (options.wordMatchMethod === 'fullWord' && (before || after)) continue;
      out.push({ location: at, length: q.length });
    }
    return out;
  }
  replace(range: NCFindTextRange, text: string) {
    this.text = this.text.slice(0, range.location) + text + this.text.slice(range.location + range.length);
  }
}

export class NCFindSession {
  searchText = '';
  options: NCTextSearchOptions = { wordMatchMethod: 'contains', caseSensitive: false };
  results: NCFindTextRange[] = [];
  highlightedIndex = -1;
  /** supportsReplacement (NCFindSession.supportsReplacement) */
  readonly supportsReplacement: boolean;
  /** NCFindSession.resultCount, observed by the bar's "n of m" label. */
  onChange: (() => void) | null = null;

  constructor(readonly searching: NCTextSearching, supportsReplacement = true) { this.supportsReplacement = supportsReplacement; }

  get resultCount() { return this.results.length; }
  /** The "1 of 3" text the find bar shows (empty when no query). */
  get summary() {
    if (!this.searchText) return '';
    return this.results.length ? `${this.highlightedIndex + 1} of ${this.results.length}` : 'No results';
  }

  performSearch(query: string) {
    this.searchText = query; this.results = this.searching.performTextSearch(query, this.options);
    this.highlightedIndex = this.results.length ? 0 : -1; this.onChange?.();
  }
  setOptions(options: Partial<NCTextSearchOptions>) { this.options = { ...this.options, ...options }; this.performSearch(this.searchText); }
  /** highlightNextResult / highlightPreviousResult wrap around. */
  highlightNextResult() { if (this.results.length) { this.highlightedIndex = (this.highlightedIndex + 1) % this.results.length; this.onChange?.(); } }
  highlightPreviousResult() { if (this.results.length) { this.highlightedIndex = (this.highlightedIndex - 1 + this.results.length) % this.results.length; this.onChange?.(); } }
  get highlightedRange(): NCFindTextRange | null { return this.results[this.highlightedIndex] ?? null; }

  replaceCurrent(text: string) {
    const r = this.highlightedRange; if (!r || !this.supportsReplacement) return;
    const keep = this.highlightedIndex; this.searching.replace(r, text);
    this.results = this.searching.performTextSearch(this.searchText, this.options);
    this.highlightedIndex = this.results.length ? Math.min(keep, this.results.length - 1) : -1; this.onChange?.();
  }
  replaceAll(text: string) {
    if (!this.supportsReplacement) return;
    for (const r of [...this.results].reverse()) this.searching.replace(r, text);
    this.performSearch(this.searchText);
  }
}

/** NCFindInteraction: owns the session and the navigator's presentation state. */
export class NCFindInteraction {
  isFindNavigatorVisible = false;
  isReplaceVisible = false;
  session: NCFindSession | null = null;
  /** optionsMenuProvider-style hook, and delegate callbacks. */
  didBeginFindSession: ((s: NCFindSession) => void) | null = null;
  didEndFindSession: ((s: NCFindSession) => void) | null = null;

  constructor(readonly sessionDelegate: { makeSession(): NCFindSession }) {}

  /** presentFindNavigator(showingReplace:) */
  presentFindNavigator(showingReplace = false) {
    if (!this.session) { this.session = this.sessionDelegate.makeSession(); this.didBeginFindSession?.(this.session); }
    this.isFindNavigatorVisible = true; this.isReplaceVisible = showingReplace && this.session.supportsReplacement;
  }
  /** dismissFindNavigator() */
  dismissFindNavigator() {
    this.isFindNavigatorVisible = false;
    if (this.session) { const s = this.session; this.session = null; this.didEndFindSession?.(s); }
  }
  /** findNext() / findPrevious() work without the navigator open, once a session has a query. */
  findNext() { this.session?.highlightNextResult(); }
  findPrevious() { this.session?.highlightPreviousResult(); }
}
