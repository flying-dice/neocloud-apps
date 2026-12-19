/**
 * Scenes (NCScene.h, NCWindowScene.h, NCSceneSession): the Window Scene API twin. Each scene has a session; the
 * NCSceneManager (the scene half of NCApplication) creates scenes through the app's configuration, connects them to
 * their delegate (`scene(_:willConnectTo:options:)`), and persists each session's state-restoration activity so a
 * reload brings the scenes back. The host (the simulator, an app) maps a connected scene to a `<nc-window>`.
 *
 *   const manager = new NCSceneManager({
 *     configurationForConnecting: () => ({ name: 'Default', delegateClass: MySceneDelegate }),
 *   });
 *   manager.restoreSessions();                        // reconnect what was open
 *   manager.requestSceneSessionActivation(null, null); // File > New Window
 */
import { NCScene as UISceneNotifications, postSceneLifecycle } from './application.js';
import { NSUserActivity, NCStateRestorationStore } from './user-activity.js';

export type NCSceneActivationState = 'unattached' | 'foregroundActive' | 'foregroundInactive' | 'background';
export type NCSceneSessionRole = 'windowApplication' | 'windowExternalDisplayNonInteractive';

export interface NCSceneConfiguration { name: string | null; role?: NCSceneSessionRole; delegateClass: new () => NCSceneDelegate }
export interface NCSceneConnectionOptions { userActivities: NSUserActivity[]; urlContexts: string[]; }

export class NCSceneSession {
  /** NCSceneSession.persistentIdentifier */
  readonly persistentIdentifier: string;
  readonly role: NCSceneSessionRole;
  readonly configuration: NCSceneConfiguration;
  /** stateRestorationActivity: written when the scene backgrounds; read at the next connect. */
  stateRestorationActivity: NSUserActivity | null = null;
  userInfo: { [key: string]: unknown } = {};
  scene: NCScene | null = null;
  constructor(configuration: NCSceneConfiguration, persistentIdentifier?: string) {
    this.configuration = configuration;
    this.role = configuration.role ?? 'windowApplication';
    this.persistentIdentifier = persistentIdentifier ?? `scene-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/** NCSceneDelegate / UIWindowSceneDelegate */
export class NCSceneDelegate {
  /** scene(_:willConnectTo:options:): build the window; session.stateRestorationActivity restores state. */
  sceneWillConnectTo?(scene: NCScene, session: NCSceneSession, options: NCSceneConnectionOptions): void;
  sceneDidDisconnect?(scene: NCScene): void;
  sceneDidBecomeActive?(scene: NCScene): void;
  sceneWillResignActive?(scene: NCScene): void;
  sceneWillEnterForeground?(scene: NCScene): void;
  sceneDidEnterBackground?(scene: NCScene): void;
  /** stateRestorationActivity(for:) */
  stateRestorationActivity?(scene: NCScene): NSUserActivity | null;
  /** scene(_:continue:) */
  sceneContinue?(scene: NCScene, userActivity: NSUserActivity): void;
}

/** The scene itself; NCScene's notification names live on the class exported from application.ts, which this extends. */
export class NCSceneObject extends UISceneNotifications {
  activationState: NCSceneActivationState = 'unattached';
  title = '';
  constructor(readonly session: NCSceneSession, readonly delegate: NCSceneDelegate) { super(); }
}
type NCScene = NCSceneObject;
/** NCWindowScene: a scene that hosts windows (the host keeps the `<nc-window>` elements here). */
export class NCWindowScene extends NCSceneObject { windows: HTMLElement[] = []; }

export interface NCSceneManagerDelegate {
  /** application(_:configurationForConnecting:options:) */
  configurationForConnecting(session: NCSceneSession | null, options: NCSceneConnectionOptions): NCSceneConfiguration;
  /** application(_:didDiscardSceneSessions:) */
  didDiscardSceneSessions?(sessions: NCSceneSession[]): void;
}

export class NCSceneManager {
  #sessions: NCSceneSession[] = [];
  /** Hook for the host: show or hide the window for a scene. */
  onSceneConnect: ((scene: NCWindowScene) => void) | null = null;
  onSceneDisconnect: ((scene: NCWindowScene) => void) | null = null;

  constructor(readonly delegate: NCSceneManagerDelegate, readonly store: NCStateRestorationStore = new NCStateRestorationStore(null, 'NCScene.')) {}

  /** NCApplication.openSessions */
  get openSessions(): NCSceneSession[] { return [...this.#sessions]; }
  /** NCApplication.connectedScenes */
  get connectedScenes(): NCWindowScene[] { return this.#sessions.flatMap((s) => (s.scene ? [s.scene as NCWindowScene] : [])); }

  /** requestSceneSessionActivation(_:userActivity:options:): a new scene, or foreground an existing session. */
  requestSceneSessionActivation(session: NCSceneSession | null, userActivity: NSUserActivity | null): NCSceneSession {
    if (session && this.#sessions.includes(session)) {
      if (session.scene) { this.#foreground(session.scene); if (userActivity) session.scene.delegate.sceneContinue?.(session.scene, userActivity); return session; }
      return this.#connect(session, userActivity);
    }
    const options: NCSceneConnectionOptions = { userActivities: userActivity ? [userActivity] : [], urlContexts: [] };
    const fresh = new NCSceneSession(this.delegate.configurationForConnecting(null, options));
    this.#sessions.push(fresh);
    return this.#connect(fresh, userActivity);
  }

  /** requestSceneSessionDestruction(_:options:): disconnect and discard the session (its restoration state goes too). */
  requestSceneSessionDestruction(session: NCSceneSession) {
    if (!this.#sessions.includes(session)) return;
    if (session.scene) this.#disconnect(session.scene as NCWindowScene);
    this.#sessions = this.#sessions.filter((s) => s !== session);
    this.store.remove(session.persistentIdentifier);
    this.#saveIndex();
    this.delegate.didDiscardSceneSessions?.([session]);
  }

  /** The user closes a window (swipes it away in the app switcher): disconnects the scene, keeps the session. */
  disconnect(scene: NCWindowScene) { this.#disconnect(scene); }

  /** A scene backgrounds: ask its delegate for the restoration activity and persist it. */
  sceneDidEnterBackground(scene: NCScene) {
    scene.activationState = 'background';
    scene.delegate.sceneDidEnterBackground?.(scene);
    postSceneLifecycle('background', scene);
    this.saveState(scene.session);
  }
  saveState(session: NCSceneSession) {
    const scene = session.scene;
    if (scene) session.stateRestorationActivity = scene.delegate.stateRestorationActivity?.(scene) ?? session.stateRestorationActivity;
    this.store.save(session.persistentIdentifier, session.stateRestorationActivity);
  }
  saveAll() { for (const s of this.#sessions) this.saveState(s); }

  /** Launch: recreate the sessions that were open, with their persisted restoration activities, and connect them. */
  restoreSessions(): NCSceneSession[] {
    let ids: string[] = [];
    try { ids = JSON.parse(this.store.restore('__index__')?.userInfo.ids as string ?? '[]'); } catch { ids = []; }
    const restored: NCSceneSession[] = [];
    for (const id of ids) {
      if (this.#sessions.some((s) => s.persistentIdentifier === id)) continue;
      const probe: NCSceneConnectionOptions = { userActivities: [], urlContexts: [] };
      const session = new NCSceneSession(this.delegate.configurationForConnecting(null, probe), id);
      session.stateRestorationActivity = this.store.restore(id);
      this.#sessions.push(session);
      this.#connect(session, null);
      restored.push(session);
    }
    return restored;
  }

  #connect(session: NCSceneSession, userActivity: NSUserActivity | null): NCSceneSession {
    const scene = new NCWindowScene(session, new session.configuration.delegateClass());
    session.scene = scene;
    const options: NCSceneConnectionOptions = { userActivities: userActivity ? [userActivity] : [], urlContexts: [] };
    scene.delegate.sceneWillConnectTo?.(scene, session, options);
    this.onSceneConnect?.(scene);
    scene.activationState = 'foregroundInactive';
    scene.delegate.sceneWillEnterForeground?.(scene);
    this.#activate(scene);
    this.#saveIndex();
    return session;
  }
  #activate(scene: NCScene) {
    for (const other of this.connectedScenes) if (other !== scene && other.activationState === 'foregroundActive') { other.delegate.sceneWillResignActive?.(other); other.activationState = 'foregroundInactive'; }
    scene.activationState = 'foregroundActive';
    scene.delegate.sceneDidBecomeActive?.(scene);
    postSceneLifecycle('foreground', scene);
  }
  #foreground(scene: NCScene) {
    if (scene.activationState === 'background') { scene.activationState = 'foregroundInactive'; scene.delegate.sceneWillEnterForeground?.(scene); }
    this.#activate(scene);
  }
  #disconnect(scene: NCWindowScene) {
    this.saveState(scene.session);
    scene.activationState = 'unattached';
    scene.delegate.sceneDidDisconnect?.(scene);
    this.onSceneDisconnect?.(scene);
    scene.session.scene = null;
    this.#saveIndex();
  }
  #saveIndex() {
    const a = new NSUserActivity('NCScene.index');
    a.userInfo = { ids: JSON.stringify(this.#sessions.filter((s) => s.scene).map((s) => s.persistentIdentifier)) };
    this.store.save('__index__', a);
  }
}
