/**
 * NCPageViewController's paging logic (NCPageViewController.h), without the DOM: the dataSource's before / after
 * lookups, the current page(s), and the delegate's transition callbacks.
 */
export type NCPageViewControllerNavigationDirection = 'forward' | 'reverse';
export type NCPageViewControllerNavigationOrientation = 'horizontal' | 'vertical';
export type NCPageViewControllerTransitionStyle = 'pageCurl' | 'scroll';

export interface NCPageViewControllerDataSource<VC> {
  viewControllerBefore(viewController: VC): VC | null;
  viewControllerAfter(viewController: VC): VC | null;
  /** Optional: with both, the page control shows `presentationCount` dots. */
  presentationCount?(): number;
  presentationIndex?(): number;
}
export interface NCPageViewControllerDelegate<VC> {
  willTransitionTo?(pendingViewControllers: VC[]): void;
  didFinishAnimating?(finished: boolean, previousViewControllers: VC[], transitionCompleted: boolean): void;
}

export class NCPageViewControllerModel<VC> {
  dataSource: NCPageViewControllerDataSource<VC> | null = null;
  delegate: NCPageViewControllerDelegate<VC> | null = null;
  transitionStyle: NCPageViewControllerTransitionStyle = 'scroll';
  navigationOrientation: NCPageViewControllerNavigationOrientation = 'horizontal';
  #current: VC[] = [];

  /** viewControllers */
  get viewControllers(): VC[] { return [...this.#current]; }

  /** setViewControllers(_:direction:animated:completion:): programmatic; the delegate is not called. */
  setViewControllers(viewControllers: VC[]) { this.#current = [...viewControllers]; }

  /** The neighbour a swipe in `direction` would reveal, or null at the ends (no dataSource: null). */
  neighbour(direction: NCPageViewControllerNavigationDirection): VC | null {
    const cur = this.#current[0];
    if (cur === undefined || !this.dataSource) return null;
    return direction === 'forward' ? this.dataSource.viewControllerAfter(cur) : this.dataSource.viewControllerBefore(cur);
  }

  /**
   * A user swipe toward `direction`. It begins (willTransitionTo), and `completed` says whether the gesture passed the half-way
   * point; a cancelled swipe leaves the current page and reports transitionCompleted = false.
   */
  swipe(direction: NCPageViewControllerNavigationDirection, completed: boolean): VC | null {
    const next = this.neighbour(direction);
    if (next === null) return null;
    this.delegate?.willTransitionTo?.([next]);
    const previous = this.#current;
    if (completed) this.#current = [next];
    this.delegate?.didFinishAnimating?.(true, previous, completed);
    return completed ? next : null;
  }

  get presentationCount(): number { return this.dataSource?.presentationCount?.() ?? 0; }
  get presentationIndex(): number { return this.dataSource?.presentationIndex?.() ?? 0; }
}

/** Which way a horizontal drag of `dx` / velocity commits: past half the page or a flick. */
export function swipeOutcome(dx: number, pageSize: number, velocity = 0): { direction: NCPageViewControllerNavigationDirection; completed: boolean } | null {
  if (dx === 0 && velocity === 0) return null;
  const movement = dx !== 0 ? dx : velocity;
  return { direction: movement < 0 ? 'forward' : 'reverse', completed: Math.abs(dx) > pageSize / 2 || Math.abs(velocity) > 0.5 };
}
