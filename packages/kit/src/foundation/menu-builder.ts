/**
 * NCMenuBuilder / NCMenuSystem (NCMenuBuilder.h, NCMenuSystem.h): the main menu (the macOS / iPadOS menu bar). The web
 * twin is a model of the menu bar: `NCMenuSystem.main` owns a root menu (Application, File, Edit, View, Window, Help),
 * asks the app delegate to customise it through `buildMenu(with:)`, and routes hardware key presses to the command whose
 * key equivalent matches (NCKeyCommand).
 *
 *   NCMenuSystem.main.delegate = { buildMenu(builder) {
 *     builder.insertChild(menu({ identifier: 'app.issue', options: ['displayInline'], children: [
 *       NCCommand.keyCommand({ title: 'New Issue', input: 'n', modifierFlags: ['command'], action: () => newIssue() }),
 *     ] }), { atStartOfMenu: NCMenu.Identifier.file });
 *   } };
 *   NCMenuSystem.main.setNeedsRebuild();            // coalesced; rebuildNow() builds synchronously
 *   window.addEventListener('keydown', (e) => NCMenuSystem.main.performKeyEquivalent(e));
 *
 * Validation: `validate(command)` runs on every command when the menu is revalidated (setNeedsRevalidate) so a command
 * can disable itself, as `validateCommand(_:)` does. Not visually measured: UIKit has no menu-bar probe on iOS.
 */
import { NCMenu, NCMenuAction, type NCActionInit, type NCMenuElement } from './menu.js';
import { NCKeyCommand, type NCKeyModifierFlag } from './key-command.js';

/** NCCommand / NCKeyCommand in a menu: an action with a key equivalent. */
export class NCCommand extends NCMenuAction {
  keyCommand: NCKeyCommand | null;
  constructor(init: NCActionInit & { keyCommand?: NCKeyCommand | null }) {
    super(init);
    this.keyCommand = init.keyCommand ?? null;
  }
  /** NCKeyCommand(title:action:input:modifierFlags:) as a menu element. */
  static keyCommand(init: { title: string; input: string; modifierFlags?: NCKeyModifierFlag[]; identifier?: string; attributes?: NCActionInit['attributes']; action: () => void }): NCCommand {
    const key = new NCKeyCommand({ title: init.title, input: init.input, modifierFlags: init.modifierFlags, action: () => init.action() });
    const c = new NCCommand({ title: init.title, identifier: init.identifier, attributes: init.attributes, keyCommand: key, handler: () => init.action() });
    return c;
  }
  /** Shortcut as drawn at the trailing edge of a menu row. */
  get shortcutDisplay(): string | null { return this.keyCommand?.shortcutDisplay ?? null; }
}

/** NCMenu.Identifier: the standard menus. */
const identifiers = {
  application: 'com.apple.menu.application', about: 'com.apple.menu.about', preferences: 'com.apple.menu.preferences',
  services: 'com.apple.menu.services', hide: 'com.apple.menu.hide', quit: 'com.apple.menu.quit',
  file: 'com.apple.menu.file', newScene: 'com.apple.menu.newScene', close: 'com.apple.menu.close', share: 'com.apple.menu.share', print: 'com.apple.menu.print',
  edit: 'com.apple.menu.edit', undoRedo: 'com.apple.menu.undoRedo', standardEdit: 'com.apple.menu.standardEdit', find: 'com.apple.menu.find',
  view: 'com.apple.menu.view', fullscreen: 'com.apple.menu.fullscreen',
  window: 'com.apple.menu.window', minimizeAndZoom: 'com.apple.menu.minimizeAndZoom', bringAllToFront: 'com.apple.menu.bringAllToFront',
  help: 'com.apple.menu.help',
} as const;
(NCMenu as unknown as { Identifier: typeof identifiers }).Identifier = identifiers;
declare module './menu.js' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NCMenu { const Identifier: typeof identifiers; }
}

export type NCMenuPlacement = { atStartOfMenu: string } | { atEndOfMenu: string } | { beforeMenu: string } | { afterMenu: string };

/** NCMenuBuilder: handed to buildMenu(with:) and validate; edits are applied to the system's root menu. */
export class NCMenuBuilder {
  constructor(public system: NCMenuBuilderRoot) {}
  /** NCMenuBuilder.menu(for:) */
  menu(forIdentifier: string): NCMenu | null { return find(this.system.root, forIdentifier)?.menu ?? null; }
  /** NCMenuBuilder.action(for:) */
  action(forIdentifier: string): NCMenuAction | null {
    let found: NCMenuAction | null = null;
    walk(this.system.root, (el) => { if (el.kind === 'action' && el.identifier === forIdentifier) found = el; });
    return found;
  }
  /** insertChild(_:atStartOfMenu:) and atEndOfMenu */
  insertChild(child: NCMenu, placement: { atStartOfMenu: string } | { atEndOfMenu: string }) {
    const id = 'atStartOfMenu' in placement ? placement.atStartOfMenu : placement.atEndOfMenu;
    const target = this.menu(id);
    if (!target) return;
    if ('atStartOfMenu' in placement) target.children.unshift(child); else target.children.push(child);
  }
  /** insertSibling(_:beforeMenu:) and afterMenu */
  insertSibling(sibling: NCMenu, placement: { beforeMenu: string } | { afterMenu: string }) {
    const id = 'beforeMenu' in placement ? placement.beforeMenu : placement.afterMenu;
    const hit = find(this.system.root, id);
    if (!hit?.parent) return;
    const i = hit.parent.children.indexOf(hit.menu);
    hit.parent.children.splice('beforeMenu' in placement ? i : i + 1, 0, sibling);
  }
  /** remove(menu:) */
  remove(menu: string) {
    const hit = find(this.system.root, menu);
    if (hit?.parent) hit.parent.children.splice(hit.parent.children.indexOf(hit.menu), 1);
  }
  /** replace(menu:with:) */
  replace(menu: string, withMenu: NCMenu) {
    const hit = find(this.system.root, menu);
    if (hit?.parent) hit.parent.children.splice(hit.parent.children.indexOf(hit.menu), 1, withMenu);
  }
  /** replaceChildren(ofMenu:from:) — the transform gets the current children. */
  replaceChildren(ofMenu: string, from: (children: NCMenuElement[]) => NCMenuElement[]) {
    const m = this.menu(ofMenu);
    if (m) m.children = from(m.children);
  }
}
export interface NCMenuBuilderRoot { root: NCMenu }

function find(root: NCMenu, id: string, parent: NCMenu | null = null): { menu: NCMenu; parent: NCMenu | null } | null {
  if (root.identifier === id) return { menu: root, parent };
  for (const c of root.children) if (c.kind === 'menu') { const r = find(c, id, root); if (r) return r; }
  return null;
}
function walk(menu: NCMenu, visit: (el: NCMenuElement) => void) {
  for (const c of menu.children) { visit(c); if (c.kind === 'menu') walk(c, visit); }
}

export interface NCMenuSystemDelegate {
  /** NCResponder.buildMenu(with:) — called on rebuild, once, for the main system. */
  buildMenu?(builder: NCMenuBuilder): void;
  /** NCResponder.validate(_:) — a command may set `attributes` to enable / disable / hide itself. */
  validate?(command: NCCommand): void;
}

export class NCMenuSystem implements NCMenuBuilderRoot {
  /** NCMenuSystem.main */
  static readonly main = new NCMenuSystem();
  delegate: NCMenuSystemDelegate | null = null;
  root: NCMenu = NCMenuSystem.defaultMenu();
  /** Called after each rebuild (the menu bar view redraws). */
  onChange: (() => void) | null = null;
  rebuildCount = 0;
  #pendingRebuild = false;
  #pendingValidate = false;

  /** The system menu before the app customises it: the standard bar, each menu with its standard groups. */
  static defaultMenu(): NCMenu {
    const id = identifiers;
    const m = (identifier: string, title: string, children: NCMenuElement[] = [], inline = false) =>
      new NCMenu({ identifier, title, options: inline ? ['displayInline'] : [], children });
    return new NCMenu({ identifier: 'com.apple.menu.root', title: '', children: [
      m(id.application, 'App', [m(id.about, '', [], true), m(id.preferences, '', [], true), m(id.services, '', [], true), m(id.hide, '', [], true), m(id.quit, '', [], true)]),
      m(id.file, 'File', [m(id.newScene, '', [], true), m(id.close, '', [], true), m(id.share, '', [], true), m(id.print, '', [], true)]),
      m(id.edit, 'Edit', [m(id.undoRedo, '', [], true), m(id.standardEdit, '', [], true), m(id.find, '', [], true)]),
      m(id.view, 'View', [m(id.fullscreen, '', [], true)]),
      m(id.window, 'Window', [m(id.minimizeAndZoom, '', [], true), m(id.bringAllToFront, '', [], true)]),
      m(id.help, 'Help'),
    ] });
  }

  /** setNeedsRebuild(): coalesced into one rebuild on the next microtask. */
  setNeedsRebuild() {
    if (this.#pendingRebuild) return;
    this.#pendingRebuild = true;
    queueMicrotask(() => { if (this.#pendingRebuild) this.rebuildNow(); });
  }
  /** setNeedsRevalidate(): coalesced; runs validate(_:) over every command. */
  setNeedsRevalidate() {
    if (this.#pendingValidate) return;
    this.#pendingValidate = true;
    queueMicrotask(() => { if (this.#pendingValidate) this.revalidateNow(); });
  }
  rebuildNow() {
    this.#pendingRebuild = false;
    this.root = NCMenuSystem.defaultMenu();
    this.delegate?.buildMenu?.(new NCMenuBuilder(this));
    this.rebuildCount += 1;
    this.revalidateNow();
  }
  revalidateNow() {
    this.#pendingValidate = false;
    for (const c of this.commands) this.delegate?.validate?.(c);
    this.onChange?.();
  }

  /** Every command in the menu, in menu order. */
  get commands(): NCCommand[] {
    const out: NCCommand[] = [];
    walk(this.root, (el) => { if (el instanceof NCCommand) out.push(el); });
    return out;
  }
  /** Menu bar entries (the top-level menus that have something to show). */
  get menuBarMenus(): NCMenu[] {
    const hasContent = (m: NCMenu): boolean => m.children.some((c) => c.kind === 'action' || (c.kind === 'menu' && hasContent(c)));
    return this.root.children.filter((c): c is NCMenu => c.kind === 'menu' && (hasContent(c) || c.identifier === identifiers.help));
  }

  /**
   * Route a key press to the command whose key equivalent matches, as the system does before the responder chain.
   * Returns true when handled (the caller should preventDefault). Disabled and hidden commands don't fire.
   */
  performKeyEquivalent(event: KeyboardEvent): boolean {
    for (const c of this.commands) {
      if (!c.keyCommand || c.isDisabled || c.isHidden || !c.keyCommand.matches(event)) continue;
      event.preventDefault?.();
      c.performWithSender(null);
      return true;
    }
    return false;
  }
}
