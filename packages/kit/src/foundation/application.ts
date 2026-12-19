/**
 * App and scene lifecycle notifications (NCApplication.h, NCScene.h), posted to NotificationCenter.default.
 *
 *   NotificationCenter.default.addObserver(this, { selector: this.sceneDidEnterBackground, name: NCScene.didEnterBackgroundNotification });
 *
 * The page is the app and its one scene: when the document becomes hidden (another tab, minimise, page close) the kit
 * posts NCScene.didEnterBackgroundNotification then NCApplication.didEnterBackgroundNotification, and the
 * willEnterForeground pair when it becomes visible again. A host that runs several apps in one page (the simulator)
 * posts the scene notifications itself, with the backgrounded app as the object (postSceneLifecycle).
 * Write unsaved work in didEnterBackground: browsers may discard a hidden page without further warning.
 */
import { NotificationCenter, NSNotification } from './notification-center.js';

export type NCApplicationState = 'active' | 'inactive' | 'background';

export class NCApplication {
  /** NCApplication.shared */
  static readonly shared = new NCApplication();
  static readonly didEnterBackgroundNotification = NSNotification.Name('UIApplicationDidEnterBackgroundNotification');
  static readonly willEnterForegroundNotification = NSNotification.Name('UIApplicationWillEnterForegroundNotification');
  static readonly didBecomeActiveNotification = NSNotification.Name('UIApplicationDidBecomeActiveNotification');
  static readonly willResignActiveNotification = NSNotification.Name('UIApplicationWillResignActiveNotification');
  /** NCApplication.applicationState */
  get applicationState(): NCApplicationState {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden' ? 'background' : 'active';
  }

  /**
   * sendAction(_:to:from:for:) — sends an action by name ('undo', 'redo', 'copy', …) to `to`, or with no target up the
   * key window's responder chain to the first responder whose canPerformAction(action, sender) is true and that has
   * a method of that name. The method is called with the sender. Returns whether a responder handled it.
   *
   *   NCApplication.shared.sendAction('undo', { to: null, from: null, for: null })
   */
  sendAction(action: string, options: { to?: object | null; from?: unknown; for?: unknown } = {}): boolean {
    const target = options.to ?? firstResponderLookup?.(action) ?? null;
    const method = target ? (target as Record<string, unknown>)[action] : undefined;
    if (typeof method !== 'function') return false;
    (method as (sender: unknown) => void).call(target, options.from ?? null);
    return true;
  }
}

/** The key window's responder for an action; installed by NCWindow (registerFirstResponderLookup). */
let firstResponderLookup: ((action: string) => object | null) | null = null;
/** @internal NCWindow installs the responder-chain lookup that sendAction(_:to:from:for:) uses with no target. */
export function registerFirstResponderLookup(lookup: (action: string) => object | null) { firstResponderLookup = lookup; }

export class NCScene {
  static readonly didEnterBackgroundNotification = NSNotification.Name('UISceneDidEnterBackgroundNotification');
  static readonly willEnterForegroundNotification = NSNotification.Name('UISceneWillEnterForegroundNotification');
  static readonly didActivateNotification = NSNotification.Name('UISceneDidActivateNotification');
  static readonly willDeactivateNotification = NSNotification.Name('UISceneWillDeactivateNotification');
}

/**
 * Posts a scene's lifecycle notifications for a host that runs several apps in one page (the simulator's home
 * gesture backgrounds one app while the page stays visible). `object` identifies the scene, e.g. the app's root view.
 */
export function postSceneLifecycle(state: 'background' | 'foreground', object: unknown = null) {
  const center = NotificationCenter.default;
  if (state === 'background') {
    center.post({ name: NCScene.willDeactivateNotification, object });
    center.post({ name: NCScene.didEnterBackgroundNotification, object });
  } else {
    center.post({ name: NCScene.willEnterForegroundNotification, object });
    center.post({ name: NCScene.didActivateNotification, object });
  }
}

let installed = false;
function installPageLifecycle() {
  if (installed || typeof document === 'undefined' || typeof window === 'undefined' || typeof document.addEventListener !== 'function') return;
  installed = true;
  const center = NotificationCenter.default;
  let background = document.visibilityState === 'hidden';
  const enterBackground = () => {
    if (background) return;
    background = true;
    center.post({ name: NCApplication.willResignActiveNotification, object: NCApplication.shared });
    postSceneLifecycle('background');
    center.post({ name: NCApplication.didEnterBackgroundNotification, object: NCApplication.shared });
  };
  const enterForeground = () => {
    if (!background) return;
    background = false;
    center.post({ name: NCApplication.willEnterForegroundNotification, object: NCApplication.shared });
    postSceneLifecycle('foreground');
    center.post({ name: NCApplication.didBecomeActiveNotification, object: NCApplication.shared });
  };
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? enterBackground() : enterForeground()));
  // pagehide fires on navigation and close, sometimes without a visibilitychange first.
  window.addEventListener('pagehide', enterBackground);
}
installPageLifecycle();
