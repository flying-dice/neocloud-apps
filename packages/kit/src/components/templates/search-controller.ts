/**
 * NCSearchController (NCSearchController.h): the search bar a view controller shows through its navigation item,
 * with activation, Cancel, the scope bar, results updating and an optional results controller.
 *
 *   const searchController = new NCSearchController(null);
 *   searchController.obscuresBackgroundDuringPresentation = false;
 *   searchController.searchResultsUpdater = this;          // updateSearchResults(searchController)
 *   searchController.searchBar.placeholder = 'Issues and Pages';
 *   searchController.searchBar.scopeButtonTitles = ['All', 'Issues', 'Pages'];
 *   searchController.scopeBarActivation = 'onSearchActivation';
 *   this.navigationItem.searchController = searchController;
 *   this.navigationItem.hidesSearchBarWhenScrolling = false;
 *
 * Focusing the field activates search: Cancel appears (automaticallyShowsCancelButton), the navigation bar's title
 * area hides on iPhone (hidesNavigationBarDuringPresentation), the content dims while the text is empty
 * (obscuresBackgroundDuringPresentation), and a results controller covers the content while there is text. Cancel
 * clears the text and deactivates.
 */
import type { NCSearchBar } from '../molecules/search-bar.js';
import '../molecules/search-bar.js';

/** NCSearchResultsUpdating */
export interface NCSearchResultsUpdating { updateSearchResults(searchController: NCSearchController): void }

/** NCSearchControllerDelegate */
export interface NCSearchControllerDelegate {
  willPresentSearchController?(searchController: NCSearchController): void;
  didPresentSearchController?(searchController: NCSearchController): void;
  willDismissSearchController?(searchController: NCSearchController): void;
  didDismissSearchController?(searchController: NCSearchController): void;
}

export type NCSearchControllerScopeBarActivation = 'automatic' | 'manual' | 'onTextEntry' | 'onSearchActivation';

export class NCSearchController {
  /** NCSearchController.searchBar */
  readonly searchBar: NCSearchBar;
  searchResultsUpdater: NCSearchResultsUpdating | null = null;
  delegate: NCSearchControllerDelegate | null = null;
  obscuresBackgroundDuringPresentation = true;
  hidesNavigationBarDuringPresentation = true;
  automaticallyShowsCancelButton = true;
  automaticallyShowsScopeBar = true;
  scopeBarActivation: NCSearchControllerScopeBarActivation = 'automatic';
  /** Show the results controller even while the text is empty. */
  showsSearchResultsController = false;
  #active = false;
  /** @internal The view controller whose navigation item holds this controller. */
  owner: (HTMLElement & { requestUpdate(): void }) | null = null;

  /** NCSearchController(searchResultsController:) */
  constructor(readonly searchResultsController: HTMLElement | null = null) {
    this.searchBar = document.createElement('nc-search-bar');
    this.searchBar.slot = 'search';
    this.searchBar.addEventListener('textDidBeginEditing', () => { this.isActive = true; });
    this.searchBar.addEventListener('textDidChange', () => { this.#sync(); this.#update(); });
    this.searchBar.addEventListener('selectedScopeButtonIndexDidChange', () => this.#update());
    this.searchBar.addEventListener('cancelButtonClicked', () => {
      this.searchBar.text = '';
      this.searchBar.searchTextField?.resignFirstResponder();
      this.isActive = false;
    });
  }

  /** NCSearchController.isActive */
  get isActive() { return this.#active; }
  set isActive(active: boolean) {
    if (active === this.#active) return;
    if (active) this.delegate?.willPresentSearchController?.(this); else this.delegate?.willDismissSearchController?.(this);
    this.#active = active;
    if (active) requestAnimationFrame(() => this.searchBar.searchTextField?.becomeFirstResponder());
    else this.searchBar.searchTextField?.resignFirstResponder();
    this.#sync();
    this.#update();
    if (active) this.delegate?.didPresentSearchController?.(this); else this.delegate?.didDismissSearchController?.(this);
  }

  /** Whether the results controller is on screen (while active, with text or showsSearchResultsController). */
  get isShowingResults() { return this.#active && !!this.searchResultsController && (this.showsSearchResultsController || !!this.searchBar.text); }
  /** Whether the content is dimmed (active, no results shown, obscuresBackgroundDuringPresentation). */
  get isObscuringBackground() { return this.#active && this.obscuresBackgroundDuringPresentation && !this.isShowingResults && !this.searchBar.text; }

  /** Reflects the presentation state on the search bar and the owning view controller. */
  #sync() {
    const bar = this.searchBar;
    // UIKit shows no Cancel for a search bar inside an iPad popover (measured from the labels picker).
    if (this.automaticallyShowsCancelButton) bar.showsCancelButton = this.#active && !bar.closest('nc-popover');
    if (this.automaticallyShowsScopeBar && bar.scopeButtonTitles.length) {
      const a = this.scopeBarActivation;
      if (a === 'onSearchActivation') bar.showsScopeBar = this.#active;
      else if (a === 'onTextEntry' || a === 'automatic') bar.showsScopeBar = this.#active && !!bar.text;
    }
    this.owner?.requestUpdate();
  }

  #update() { this.searchResultsUpdater?.updateSearchResults(this); }
}
