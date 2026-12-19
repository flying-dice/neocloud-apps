/**
 * NCDragInteraction / NCDropInteraction: make any view a drag source or a drop target (in-app drags; the existing
 * collection-view drag and drop in drag-and-drop.ts is the cell-level counterpart and shares NCDragItem and
 * NSItemProvider).
 *
 *   source.addInteraction(new NCDragInteraction({
 *     itemsForBeginning: (interaction, session) => [item],        // NCDragItem(itemProvider: NSItemProvider("42"))
 *   }));
 *   target.addInteraction(new NCDropInteraction({
 *     sessionDidUpdate: () => new NCDropProposal('copy'),
 *     performDrop: (interaction, session) => { ... session.items ... },
 *   }));
 *
 * A mouse starts a drag after 4 pt of movement; a touch needs a 350 ms long press first (UIKit's lift). The drag
 * preview is a translucent clone of the view that follows the pointer. The drag/drop state machine (DragCoordinator)
 * is plain logic with an injectable hit test, so it runs and is tested without a DOM.
 */
import type { NCDragItem, NCDropOperation } from './drag-and-drop.js';

export type { NCDropOperation };

/** NCDropProposal(operation:) */
export class NCDropProposal {
  /** NCDropProposal.isPrecise */
  isPrecise = false;
  /** NCDropProposal.prefersFullSizePreview */
  prefersFullSizePreview = false;
  constructor(readonly operation: NCDropOperation) {}
}

/** NCInteractionSession and NCInteractionSession in one: the items of the drag and where it is. */
export class NCInteractionSession {
  /** NCInteractionSession.localContext */
  localContext: unknown = null;
  /** @internal */ point: { x: number; y: number };
  constructor(public items: NCDragItem[], point: { x: number; y: number }, readonly sourceView: HTMLElement | null = null) { this.point = point; }
  /** NCInteractionSession.localDragSession / NCInteractionSession */
  get localDragSession() { return this; }
  /** NCInteractionSession.canAddItems */
  canAddItems = true;
  /** location(in:) — the pointer in the view's own space (points from its top-left). */
  location(view: { getBoundingClientRect(): { left: number; top: number } }) {
    const r = view.getBoundingClientRect();
    return { x: this.point.x - r.left, y: this.point.y - r.top };
  }
  /** add(_ items:) */
  add(items: NCDragItem[]) { this.items.push(...items); }
}

export interface NCDragInteractionDelegate {
  /** dragInteraction(_:itemsForBeginning:): the items to drag; an empty list cancels the drag. */
  itemsForBeginning(interaction: NCDragInteraction, session: NCInteractionSession): NCDragItem[];
  /** dragInteraction(_:sessionWillBegin:) */
  sessionWillBegin?(interaction: NCDragInteraction, session: NCInteractionSession): void;
  /** dragInteraction(_:session:didEndWith:) — `operation` is what the drop target proposed ('cancel' when it was dropped nowhere). */
  sessionDidEnd?(interaction: NCDragInteraction, session: NCInteractionSession, operation: NCDropOperation): void;
  /** dragInteraction(_:sessionAllowsMoveOperation:) (default true) */
  sessionAllowsMoveOperation?(interaction: NCDragInteraction, session: NCInteractionSession): boolean;
  /** dragInteraction(_:sessionIsRestrictedToDraggingApplication:) (always true: drags stay in the page) */
  sessionIsRestrictedToDraggingApplication?(interaction: NCDragInteraction, session: NCInteractionSession): boolean;
}

export interface NCDropInteractionDelegate {
  /** dropInteraction(_:canHandle:) (default true) */
  canHandle?(interaction: NCDropInteraction, session: NCInteractionSession): boolean;
  /** dropInteraction(_:sessionDidEnter:) */
  sessionDidEnter?(interaction: NCDropInteraction, session: NCInteractionSession): void;
  /** dropInteraction(_:sessionDidUpdate:) — the proposal; default is a 'cancel' (nothing is accepted without a delegate). */
  sessionDidUpdate?(interaction: NCDropInteraction, session: NCInteractionSession): NCDropProposal;
  /** dropInteraction(_:sessionDidExit:) */
  sessionDidExit?(interaction: NCDropInteraction, session: NCInteractionSession): void;
  /** dropInteraction(_:performDrop:) */
  performDrop?(interaction: NCDropInteraction, session: NCInteractionSession): void;
  /** dropInteraction(_:concludeDrop:) */
  concludeDrop?(interaction: NCDropInteraction, session: NCInteractionSession): void;
  /** dropInteraction(_:sessionDidEnd:) */
  sessionDidEnd?(interaction: NCDropInteraction, session: NCInteractionSession): void;
}

/** The registered drop interactions, hit-tested by their view's rect (innermost, then most recently added, wins). */
const dropInteractions = new Set<NCDropInteraction>();

/** Where a drop target sits: replaced in tests; the default uses the view's bounding rect. */
export let hitTestDropInteractions = (point: { x: number; y: number }): NCDropInteraction[] =>
  [...dropInteractions].filter((d) => { const r = d.view?.getBoundingClientRect(); return !!r && point.x >= r.left && point.x < r.right && point.y >= r.top && point.y < r.bottom; })
    .sort((a, b) => (a.view!.contains(b.view!) ? 1 : b.view!.contains(a.view!) ? -1 : 0));
export function setDropHitTest(fn: typeof hitTestDropInteractions) { hitTestDropInteractions = fn; }

/** The state machine behind one drag: lift, move across targets, drop or cancel. */
export class DragCoordinator {
  readonly session: NCInteractionSession;
  #over: NCDropInteraction | null = null;
  #entered = new Set<NCDropInteraction>();
  #proposal: NCDropProposal | null = null;
  #ended = false;
  constructor(readonly source: NCDragInteraction, items: NCDragItem[], point: { x: number; y: number }, onChange?: (operation: NCDropOperation, target: NCDropInteraction | null) => void) {
    this.session = new NCInteractionSession(items, point, source.view);
    this.onChange = onChange ?? null;
  }
  onChange: ((operation: NCDropOperation, target: NCDropInteraction | null) => void) | null;
  /** The target the pointer is over that accepts the session, and its proposal. */
  get target() { return this.#over; }
  get proposal() { return this.#proposal; }

  move(point: { x: number; y: number }) {
    if (this.#ended) return;
    this.session.point = point;
    const hit = hitTestDropInteractions(point).find((d) => d.isEnabled && (d.delegate.canHandle?.(d, this.session) ?? true)) ?? null;
    if (hit !== this.#over) {
      if (this.#over) this.#over.delegate.sessionDidExit?.(this.#over, this.session);
      this.#over = hit;
      this.#proposal = null;
      if (hit) { this.#entered.add(hit); hit.delegate.sessionDidEnter?.(hit, this.session); }
    }
    if (hit) this.#proposal = hit.delegate.sessionDidUpdate?.(hit, this.session) ?? new NCDropProposal('cancel');
    this.onChange?.(this.operation, this.#over);
  }
  /** The operation the drop would perform now ('move' is refused when the source disallows it). */
  get operation(): NCDropOperation {
    const op = this.#proposal?.operation ?? 'cancel';
    if (op === 'move' && this.source.delegate.sessionAllowsMoveOperation?.(this.source, this.session) === false) return 'cancel';
    return op;
  }
  /** Releases the pointer: performs the drop when the target accepts it. Returns the operation performed. */
  drop(point: { x: number; y: number }): NCDropOperation {
    this.move(point);
    const target = this.#over, op = this.operation;
    const accepted = target && (op === 'copy' || op === 'move');
    if (accepted) { target.delegate.performDrop?.(target, this.session); target.delegate.concludeDrop?.(target, this.session); }
    else if (target) target.delegate.sessionDidExit?.(target, this.session);
    this.#finish(accepted ? op : 'cancel');
    return accepted ? op : 'cancel';
  }
  /** Cancels the drag (Escape, pointercancel). */
  cancel() {
    if (this.#over) this.#over.delegate.sessionDidExit?.(this.#over, this.session);
    this.#finish('cancel');
  }
  #finish(op: NCDropOperation) {
    if (this.#ended) return;
    this.#ended = true;
    for (const d of this.#entered) d.delegate.sessionDidEnd?.(d, this.session);
    this.source.sessionEnded(this.session, op);
  }
}

const MOUSE_SLOP = 4, TOUCH_LIFT_MS = 350, TOUCH_SLOP = 10;

export class NCDragInteraction {
  /** NCInteraction.view */
  view: HTMLElement | null = null;
  /** NCDragInteraction.isEnabled */
  isEnabled = true;
  /** NCDragInteraction.allowsSimultaneousRecognition */
  allowsSimultaneousRecognition = false;
  /** The drag in progress (NCDragInteraction.session is not public API, the coordinator is how the kit tracks it). */
  coordinator: DragCoordinator | null = null;
  #ghost: HTMLElement | null = null;
  #cleanup: (() => void) | null = null;

  constructor(readonly delegate: NCDragInteractionDelegate) {}

  /** NCInteraction.didMove(to:) */
  didMove(view: HTMLElement | null) {
    this.#cleanup?.(); this.#cleanup = null;
    if (!view) this.coordinator?.cancel();
    this.view = view;
    if (!view) return;
    const down = (e: PointerEvent) => this.pointerDown(e);
    view.addEventListener('pointerdown', down);
    view.style.touchAction = 'none';
    this.#cleanup = () => view.removeEventListener('pointerdown', down);
  }

  /** @internal asks the delegate for items and starts the coordinator (no items, no drag). */
  begin(point: { x: number; y: number }, onChange?: NonNullable<DragCoordinator['onChange']>): DragCoordinator | null {
    if (!this.isEnabled || this.coordinator) return null;
    const provisional = new NCInteractionSession([], point, this.view);
    const items = this.delegate.itemsForBeginning(this, provisional);
    if (!items.length) return null;
    const c = new DragCoordinator(this, items, point, onChange);
    this.coordinator = c;
    this.delegate.sessionWillBegin?.(this, c.session);
    return c;
  }
  /** @internal */
  sessionEnded(session: NCInteractionSession, op: NCDropOperation) {
    this.coordinator = null;
    this.#removeGhost();
    this.delegate.sessionDidEnd?.(this, session, op);
  }

  #removeGhost() { this.#ghost?.remove(); this.#ghost = null; }

  private pointerDown(e: PointerEvent) {
    const view = this.view;
    if (!view || !this.isEnabled || this.coordinator || (e.button !== 0 && e.pointerType === 'mouse')) return;
    const touch = e.pointerType !== 'mouse';
    const start = { x: e.clientX, y: e.clientY };
    let lifted = !touch, timer: ReturnType<typeof setTimeout> | null = null;
    let drag: DragCoordinator | null = null;
    const offset = { x: 0, y: 0 };
    const r = view.getBoundingClientRect();
    offset.x = start.x - r.left; offset.y = start.y - r.top;
    const finish = () => {
      if (timer) clearTimeout(timer);
      removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', cancel, true); removeEventListener('keydown', key, true);
    };
    const place = (p: { x: number; y: number }) => { if (this.#ghost) this.#ghost.style.transform = `translate(${p.x - offset.x}px, ${p.y - offset.y}px)`; };
    const startDrag = (p: { x: number; y: number }) => {
      drag = this.begin(p);
      if (!drag) { finish(); return; }
      const g = view.cloneNode(true) as HTMLElement;
      Object.assign(g.style, { position: 'fixed', left: '0', top: '0', margin: '0', width: `${r.width}px`, height: `${r.height}px`, opacity: '0.8', pointerEvents: 'none', zIndex: '10000', boxShadow: '0 8px 24px rgba(0,0,0,.25)' });
      document.body.append(g);
      this.#ghost = g; place(p);
    };
    if (touch) timer = setTimeout(() => { lifted = true; startDrag(start); }, TOUCH_LIFT_MS);
    const move = (ev: PointerEvent) => {
      const p = { x: ev.clientX, y: ev.clientY };
      if (!drag) {
        const d = Math.hypot(p.x - start.x, p.y - start.y);
        if (touch && !lifted) { if (d > TOUCH_SLOP) finish(); return; }
        if (d < MOUSE_SLOP) return;
        startDrag(p);
        if (!drag) return;
      }
      place(p); drag.move(p); ev.preventDefault();
    };
    const up = (ev: PointerEvent) => { finish(); if (drag) { drag.drop({ x: ev.clientX, y: ev.clientY }); drag = null; } };
    const cancel = () => { finish(); drag?.cancel(); drag = null; };
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') cancel(); };
    addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', cancel, true); addEventListener('keydown', key, true);
  }
}

export class NCDropInteraction {
  view: HTMLElement | null = null;
  /** NCDropInteraction.allowsSimultaneousDropSessions */
  allowsSimultaneousDropSessions = false;
  isEnabled = true;
  constructor(readonly delegate: NCDropInteractionDelegate) {}
  /** NCInteraction.didMove(to:) */
  didMove(view: HTMLElement | null) {
    this.view = view;
    if (view) dropInteractions.add(this); else dropInteractions.delete(this);
  }
  /** @internal for tests and custom hit tests */
  static get registered() { return [...dropInteractions]; }
}
