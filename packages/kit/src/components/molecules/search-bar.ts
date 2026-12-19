/**
 * <nc-search-bar> — NCSearchBar (NCSearchBar.h)
 * text, placeholder, prompt, showsCancelButton, showsBookmarkButton, scopeButtonTitles,
 * selectedScopeButtonIndex, showsScopeBar, searchBarStyle (default | prominent | minimal).
 * Events: textDidChange, searchButtonClicked, cancelButtonClicked, selectedScopeButtonIndexDidChange
 * (NCSearchBarDelegate method names); `delegate` receives the same calls.
 */
import { html, css, nothing } from 'lit';
import { NCView, define } from '../../foundation/view.js';
import { sysFont } from '../shared.js';
import '../atoms/search-text-field.js';
import '../atoms/segmented-control.js';
import type { NCSearchTextField } from '../atoms/search-text-field.js';
import type { NCTextAutocapitalizationType } from '../atoms/text-field.js';

/** NCSearchBarDelegate. Method names follow the selector after the search bar argument. */
export interface NCSearchBarDelegate {
  /** searchBar(_:textDidChange:) */
  textDidChange?(searchBar: NCSearchBar, searchText: string): void;
  /** searchBarSearchButtonClicked(_:) — Return in the search field. */
  searchBarSearchButtonClicked?(searchBar: NCSearchBar): void;
  /** searchBarCancelButtonClicked(_:) */
  searchBarCancelButtonClicked?(searchBar: NCSearchBar): void;
  /** NCSearchBarDelegate.searchBarBookmarkButtonClicked(_:) */
  searchBarBookmarkButtonClicked?(searchBar: NCSearchBar): void;
  /** searchBarTextDidBeginEditing(_:) */
  searchBarTextDidBeginEditing?(searchBar: NCSearchBar): void;
  /** searchBarTextDidEndEditing(_:) */
  searchBarTextDidEndEditing?(searchBar: NCSearchBar): void;
  /** searchBar(_:selectedScopeButtonIndexDidChange:) */
  selectedScopeButtonIndexDidChange?(searchBar: NCSearchBar, selectedScope: number): void;
}

export class NCSearchBar extends NCView {
  static override properties = {
    ...NCView.properties,
    text: {},
    placeholder: {},
    prompt: {},
    showsCancelButton: { type: Boolean, attribute: 'shows-cancel-button' },
    showsBookmarkButton: { type: Boolean, attribute: 'shows-bookmark-button' },
    bookmarkImage: { attribute: 'bookmark-image' },
    bookmarkLabel: { attribute: 'bookmark-label' },
    scopeButtonTitles: { attribute: 'scope-button-titles', converter: { fromAttribute: (v: string | null) => (v ? v.split(',').map((s) => s.trim()) : []) } },
    selectedScopeButtonIndex: { type: Number, attribute: 'selected-scope-button-index' },
    showsScopeBar: { type: Boolean, attribute: 'shows-scope-bar' },
    searchBarStyle: { attribute: 'search-bar-style' },
    isEnabled: { type: Boolean, attribute: 'is-enabled', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
  };
  text = '';
  placeholder = 'Search';
  prompt: string | null = null;
  showsCancelButton = false;
  showsBookmarkButton = false;
  /** The bookmark button's symbol (setImage(_:for: .bookmark)); iOS's search fields show the dictation mic there. */
  bookmarkImage = 'microphone.fill';
  bookmarkLabel = 'Dictate';
  scopeButtonTitles: string[] = [];
  selectedScopeButtonIndex = 0;
  showsScopeBar = false;
  searchBarStyle: 'default' | 'prominent' | 'minimal' = 'default';
  isEnabled = true;
  /** NCSearchBar.delegate */
  delegate: NCSearchBarDelegate | null = null;
  /**
   * UITextInputTraits.autocapitalizationType of the search field: .sentences, as UIKit's (the simulator's search
   * keyboard starts shifted; apps that search lowercase names set .none, as the Projects labels picker does).
   */
  autocapitalizationType: NCTextAutocapitalizationType = 'sentences';

  #editing = false;
  get searchTextField(): NCSearchTextField | null { return this.renderRoot.querySelector('nc-search-text-field'); }
  override get canBecomeFirstResponder() { return true; }
  /** becomeFirstResponder(): focuses the search field. */
  override becomeFirstResponder() { return this.searchTextField?.becomeFirstResponder() ?? false; }
  override resignFirstResponder() { return this.searchTextField?.resignFirstResponder() ?? true; }

  static override styles = [NCView.baseStyles, css`
    :host { display: block; padding: var(--nc-m-search-bar-field-inset-v) var(--nc-m-search-bar-field-inset-h); }
    /* probe: a standalone default-style bar draws a hairline separator on its top and bottom edges; one held in a
       navigation item (slot="search") sits on the navigation bar's own background and draws none. */
    :host(:not([slot])) { position: relative; }
    :host(:not([slot]))::before, :host(:not([slot]))::after { content: ''; position: absolute; inset-inline: 0; height: var(--nc-hairline, 1px); background: var(--nc-color-separator); }
    :host(:not([slot]))::before { top: 0; }
    :host(:not([slot]))::after { bottom: 0; }
    .row { display: flex; align-items: center; gap: 12px; }
    .field { position: relative; flex: 1; min-width: 0; display: flex; }
    .field > nc-search-text-field { flex: 1; min-width: 0; }
    /* The bookmark button sits at the field's trailing edge, where the clear button shows while there is text. */
    .bookmark { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: grid; place-items: center;
      width: 28px; height: 28px; padding: 0; border: 0; background: none; cursor: pointer; }
    .bookmark:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 1px; border-radius: 6px; }
    /* probe (search-bar): inside a bar the placeholder is secondaryLabel, the magnifier's grey; a bare NCSearchTextField keeps placeholderText. */
    nc-search-text-field { --nc-color-placeholder-text: var(--nc-color-secondary-label); flex: 1; --nc-m-search-field-height: calc(var(--nc-m-search-bar-height) - 2 * var(--nc-m-search-bar-field-inset-v)); }
    /* Measured from UIKit: a 30 pt button 2 pt below the field's top edge (the field is 36 pt), its title centred. */
    .cancel { all: unset; color: var(--nc-tint); ${sysFont(17)}; white-space: nowrap; cursor: default; height: 30px; display: flex; align-items: center; align-self: flex-start; margin-top: 2px; }
    .cancel:active { opacity: 0.2; }
    /* probe (search-bar-cancel): UIKit's Cancel is disabled (tertiaryLabel) until the field is editing. */
    .cancel[data-idle] { color: var(--nc-color-tertiary-label); }
    .cancel[data-idle][data-dark] { color: var(--nc-color-quaternary-label); }
    /* Integrated in a regular-width navigation bar: a 664 pt field centred in the bar, Cancel at the trailing edge. */
    :host([integrated]) { padding-top: 7px; padding-bottom: 8px; }
    :host([integrated]) .row { position: relative; justify-content: center; }
    :host([integrated]) nc-search-text-field { flex: none; width: 664px; max-width: 100%; }
    :host([integrated]) .cancel { position: absolute; inset-inline-end: 0; top: 0; bottom: 0; margin-block: auto; height: 30px; display: flex; align-items: center; }
    :host([integrated]) .scope { margin-top: 11px; justify-content: center; }
    :host([integrated]) .scope nc-segmented-control { flex: none; width: 410px; max-width: 100%; }
    .prompt { text-align: center; ${sysFont(13)}; color: var(--nc-color-secondary-label); padding-bottom: 8px; }
    .scope { margin-top: 10px; display: flex; }
    .scope nc-segmented-control { flex: 1; }
  `];

  protected override render() {
    return html`
      ${this.prompt ? html`<div class="prompt" part="prompt">${this.prompt}</div>` : nothing}
      <div class="row">
        <div class="field">
        <nc-search-text-field part="search-field" .text=${this.text} .placeholder=${this.placeholder} ?disabled=${!this.isEnabled}
          .autocapitalizationType=${this.autocapitalizationType}
          @editingChanged=${(e: CustomEvent) => { e.stopPropagation(); this.text = e.detail.text; this.delegate?.textDidChange?.(this, this.text); this.dispatchEvent(new CustomEvent('textDidChange', { detail: { text: this.text }, bubbles: true, composed: true })); }}
          @primaryActionTriggered=${(e: Event) => { e.stopPropagation(); this.delegate?.searchBarSearchButtonClicked?.(this); this.dispatchEvent(new CustomEvent('searchButtonClicked', { bubbles: true, composed: true })); }}
          @editingDidBegin=${() => { this.#editing = true; this.requestUpdate(); this.delegate?.searchBarTextDidBeginEditing?.(this); this.dispatchEvent(new CustomEvent('textDidBeginEditing', { bubbles: true, composed: true })); }}
          @editingDidEnd=${() => { this.#editing = false; this.requestUpdate(); this.delegate?.searchBarTextDidEndEditing?.(this); this.dispatchEvent(new CustomEvent('textDidEndEditing', { bubbles: true, composed: true })); }}></nc-search-text-field>
        ${this.showsBookmarkButton && !this.text ? html`<button class="bookmark" part="bookmark-button" aria-label=${this.bookmarkLabel}
          @click=${() => { this.delegate?.searchBarBookmarkButtonClicked?.(this); this.dispatchEvent(new CustomEvent('bookmarkButtonClicked', { bubbles: true, composed: true })); }}>
          <nc-image-view image=${this.bookmarkImage} tint-color="secondaryLabel" point-size="17" aria-hidden="true"></nc-image-view></button>` : nothing}
        </div>
        ${this.showsCancelButton ? html`<button class="cancel" part="cancel-button" ?data-idle=${!this.#editing && !this.text} ?data-dark=${this.traitCollection.userInterfaceStyle === 'dark'} @click=${() => { this.delegate?.searchBarCancelButtonClicked?.(this); this.dispatchEvent(new CustomEvent('cancelButtonClicked', { bubbles: true, composed: true })); }}>Cancel</button>` : nothing}
      </div>
      ${this.showsScopeBar && this.scopeButtonTitles.length ? html`<div class="scope" part="scope-bar">
        <nc-segmented-control .items=${this.scopeButtonTitles.map((title) => ({ title }))} .selectedSegmentIndex=${this.selectedScopeButtonIndex}
          @valueChanged=${(e: CustomEvent) => { e.stopPropagation(); this.selectedScopeButtonIndex = e.detail.selectedSegmentIndex; this.delegate?.selectedScopeButtonIndexDidChange?.(this, this.selectedScopeButtonIndex); this.dispatchEvent(new CustomEvent('selectedScopeButtonIndexDidChange', { detail: { selectedScope: this.selectedScopeButtonIndex }, bubbles: true, composed: true })); }}></nc-segmented-control></div>` : nothing}`;
  }
}
define('nc-search-bar', NCSearchBar);
declare global { interface HTMLElementTagNameMap { 'nc-search-bar': NCSearchBar } }
