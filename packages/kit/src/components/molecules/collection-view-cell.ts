/**
 * <nc-collection-view-cell> — NCCollectionViewCell (NCCollectionViewCell.h): a cell for compositional layouts.
 * Content comes from a contentConfiguration (NCContentConfiguration → makeContentView()), or from subviews added to
 * the cell (its light DOM is its contentView); the background from a backgroundConfiguration. Subclass it for custom
 * cells (register the subclass's tag in a CellRegistration).
 *
 *   class IssueCardConfiguration implements NCContentConfiguration {
 *     constructor(readonly issue: Issue) {}
 *     makeContentView() { return new IssueCardContentView(this); }
 *     updated(state: NCCellConfigurationState) { return this; }
 *   }
 *   cell.contentConfiguration = new IssueCardConfiguration(issue);
 *   cell.backgroundConfiguration = NCBackgroundConfiguration.listCell();
 */
import { html, css, nothing, type PropertyValues } from 'lit';
import type { NCTraitCollection } from '../../foundation/trait-collection.js';
import { NCView, define, closestKind } from '../../foundation/view.js';
import { cssColor, type NCColor } from '../../foundation/color.js';
import '../../foundation/shape.js';

/** NCCellConfigurationState (NCConfigurationState): what content and background configurations react to. */
export interface NCCellConfigurationState {
  isSelected: boolean; isHighlighted: boolean; isEditing: boolean; isDisabled: boolean; isFocused: boolean; isExpanded: boolean; isSwiped: boolean;
  /** The cell's trait collection (appearance, size classes). */
  traitCollection: NCTraitCollection;
}
/** NCConfigurationState */
export type NCConfigurationState = NCCellConfigurationState;

/** NCContentConfiguration protocol. */
export interface NCContentConfiguration {
  makeContentView(): HTMLElement & NCContentView;
  updated?(state: NCCellConfigurationState): NCContentConfiguration;
}

/** NCContentView protocol: a view that renders a content configuration (assigning updates it in place). */
export interface NCContentView { configuration: NCContentConfiguration }

/** NCBackgroundConfiguration */
export class NCBackgroundConfiguration {
  backgroundColor: string | NCColor | null = null;
  cornerRadius = 0;
  strokeColor: string | NCColor | null = null;
  strokeWidth = 0;
  /** @internal From listCell(): in a list cell, the colour follows the list's appearance (plain, grouped, sidebar). */
  adaptsToList = false;
  /** Inset from the cell's edges (backgroundInsets). */
  backgroundInsets = { top: 0, leading: 0, bottom: 0, trailing: 0 };

  /** iOS 18 `.listCell()`: the list's cell background, here secondarySystemGroupedBackground. */
  static listCell() { const c = new NCBackgroundConfiguration(); c.backgroundColor = 'secondarySystemGroupedBackground'; c.adaptsToList = true; return c; }
  static listGroupedCell() { return NCBackgroundConfiguration.listCell(); }
  static listPlainCell() { const c = new NCBackgroundConfiguration(); c.backgroundColor = 'systemBackground'; return c; }
  static clear() { return new NCBackgroundConfiguration(); }

  /** updated(for:): the configuration for a state — highlighted or selected list cells take the system highlight. */
  updated(state: NCCellConfigurationState): NCBackgroundConfiguration {
    const c = this.copy();
    if ((state.isHighlighted || state.isSelected) && this.backgroundColor) c.backgroundColor = 'systemGray4';
    return c;
  }

  copy() {
    const c = new NCBackgroundConfiguration();
    Object.assign(c, this, { backgroundInsets: { ...this.backgroundInsets } });
    return c;
  }
}

/**
 * <nc-collection-reusable-view> — NCCollectionReusableView: the base of cells, supplementary and decoration views.
 * Subclass it for a decoration view registered with layout.register(_:forDecorationViewOfKind:).
 */
export class NCCollectionReusableView extends NCView {
  /** prepareForReuse() override point. */
  prepareForReuse() {}
}
define('nc-collection-reusable-view', NCCollectionReusableView);

/**
 * A lifted drag preview's fill (UIKit pixels): the cell's colour mixed 5% toward (135,135,175) in light and unchanged in dark across
 * the card, with a 6 pt band at each side that is 2.5% toward (135,135,175) in light and 21.4% toward black in dark.
 */
const liftedBandFill = (c: string) => `light-dark(color-mix(in srgb, ${c} 97.5%, rgb(135,135,175)), color-mix(in srgb, ${c} 78.6%, black))`;
const liftedCoreFill = (c: string) => `light-dark(color-mix(in srgb, ${c} 95%, rgb(135,135,175)), ${c})`;

export class NCCollectionViewCell extends NCCollectionReusableView {
  static override properties = {
    ...NCView.properties,
    isSelected: { type: Boolean, attribute: 'selected', reflect: true },
    isHighlighted: { type: Boolean, attribute: 'highlighted', reflect: true },
    backgroundConfiguration: { attribute: false },
    isLifted: { type: Boolean, attribute: 'lifted', reflect: true },
  };
  /** Set while the cell is the drag preview: UIKit tints a lifted preview's fill (light 255 to 249,249,251; dark side bands 28 to 22,22,24). */
  isLifted = false;
  isSelected = false;
  isHighlighted = false;
  backgroundConfiguration: NCBackgroundConfiguration | null = null;
  #contentConfiguration: NCContentConfiguration | null = null;
  #contentView: (HTMLElement & NCContentView) | null = null;

  static override styles = [NCView.baseStyles, css`
    :host { display: block; position: relative; box-sizing: border-box; cursor: default; user-select: none; -webkit-user-select: none; }
    .bg { position: absolute; z-index: 0; pointer-events: none; }
    .content { position: relative; z-index: 1; height: 100%; }
    :host([highlighted]) .content { opacity: 0.85; }
    /* UIKit's lifted preview fades the cell's content to 80% (light text 0 to 45, a blue checkbox 0,122,255 to 47,141,255; dark text 255 to 210). */
    :host([lifted]) .content { opacity: 0.8; }
  `];

  constructor() {
    super();
    this.addEventListener('click', () => this.activate());
    this.addEventListener('pointerdown', this.onDown);
    this.addEventListener('contextmenu', (e) => { if (this.requestContextMenu({ x: e.clientX, y: e.clientY })) e.preventDefault(); });
  }

  /** NCCollectionViewCell.contentView: subviews of a custom cell go here (the cell's own light DOM). */
  get contentView(): NCView { return this; }

  /** NCCollectionViewCell.configurationState */
  get configurationState(): NCCellConfigurationState {
    return { isSelected: this.isSelected, isHighlighted: this.isHighlighted, isEditing: false, isDisabled: false, isFocused: this.matches(':focus-within'),
      isExpanded: false, isSwiped: false, traitCollection: this.traitCollection };
  }

  /**
   * updateConfiguration(using:) — override to update content and background configurations for a state. Called when the
   * cell's state (selection, highlight, traits) changes and after setNeedsUpdateConfiguration().
   */
  updateConfiguration(_state: NCCellConfigurationState): void {}
  /** NCCollectionViewCell.configurationUpdateHandler: (cell, state) => …, as an alternative to subclassing. */
  configurationUpdateHandler: ((cell: NCCollectionViewCell, state: NCCellConfigurationState) => void) | null = null;
  /** setNeedsUpdateConfiguration() */
  setNeedsUpdateConfiguration() {
    if (this.#configurationPending) return;
    this.#configurationPending = true;
    queueMicrotask(() => { this.#configurationPending = false; this.#applyState(); });
  }
  #configurationPending = false;
  #applyState() {
    const state = this.configurationState;
    // Content configurations follow the state (updated(for:)), as automaticallyUpdatesContentConfiguration does.
    if (this.#contentConfiguration?.updated && this.#contentView) this.#contentView.configuration = this.#contentConfiguration.updated(state);
    this.updateConfiguration(state);
    this.configurationUpdateHandler?.(this, state);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has('isSelected') || changed.has('isHighlighted')) this.setNeedsUpdateConfiguration();
  }
  protected override traitCollectionDidChange(previous: NCTraitCollection) {
    super.traitCollectionDidChange(previous);
    this.setNeedsUpdateConfiguration();
  }
  override connectedCallback() {
    super.connectedCallback();
    this.setNeedsUpdateConfiguration();
  }

  get contentConfiguration(): NCContentConfiguration | null { return this.#contentConfiguration; }
  set contentConfiguration(c: NCContentConfiguration | null) {
    this.#contentConfiguration = c;
    const resolved = c?.updated?.(this.configurationState) ?? c;
    if (!resolved) { this.#contentView?.remove(); this.#contentView = null; return; }
    // Reuse the content view when it renders the same kind of configuration (NCContentView.configuration = …).
    if (this.#contentView && this.#contentView.configuration?.constructor === resolved.constructor) {
      this.#contentView.configuration = resolved;
    } else {
      this.#contentView?.remove();
      this.#contentView = resolved.makeContentView();
      this.append(this.#contentView);
    }
  }

  private onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const list = closestKind(this, 'collectionView') as (HTMLElement & { canBeginDrag?(c: HTMLElement): boolean; beginDrag?(c: HTMLElement, e: PointerEvent): boolean; shouldHighlightCell?(c: HTMLElement): boolean }) | null;
    if (list?.shouldHighlightCell?.(this) === false) return;
    this.isHighlighted = true;
    const draggable = !!list?.canBeginDrag?.(this);
    const mouse = e.pointerType === 'mouse';
    let lifted = false;
    // Long press: lifts a draggable cell (move to drag, release for the menu), otherwise opens the context menu.
    const press = setTimeout(() => {
      if (!this.isHighlighted) return;
      if (draggable && !mouse) { lifted = true; return; }
      if (this.requestContextMenu(null)) { this.isHighlighted = false; this.suppressClick = true; }
    }, 500);
    const cleanup = () => { clearTimeout(press); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('pointermove', moved); };
    const up = () => {
      cleanup();
      this.isHighlighted = false;
      if (lifted) { this.suppressClick = true; this.requestContextMenu(null); }
    };
    const cancel = () => { cleanup(); this.isHighlighted = false; };
    const moved = (ev: PointerEvent) => {
      const d = Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY);
      if (d > 10) clearTimeout(press);
      if (draggable && (mouse || lifted) && d > 6) {
        cleanup();
        this.isHighlighted = false;
        if (list?.beginDrag?.(this, e)) this.suppressClick = true;
      } else if (d > 10 && !draggable) { this.isHighlighted = false; }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('pointermove', moved);
  };
  private suppressClick = false;

  private activate() {
    if (this.suppressClick) { this.suppressClick = false; return; }
    this.isSelected = true;
    this.dispatchEvent(new CustomEvent('didSelectItem', { bubbles: true, composed: true, detail: { cell: this } }));
  }

  private requestContextMenu(point: { x: number; y: number } | null): boolean {
    const list = closestKind(this, 'collectionView') as (HTMLElement & { presentContextMenu?(c: HTMLElement, p: { x: number; y: number } | null): boolean }) | null;
    return list?.presentContextMenu?.(this, point) ?? false;
  }

  protected override render() {
    const b = this.backgroundConfiguration;
    const lift = this.isLifted && b?.backgroundColor ? cssColor(b.backgroundColor, 'transparent') : null;
    const inset = b ? `inset:${b.backgroundInsets.top}px ${b.backgroundInsets.trailing}px ${b.backgroundInsets.bottom}px ${b.backgroundInsets.leading}px` : '';
    const bg = b && (b.backgroundColor || b.strokeColor) ? html`<nc-shape class="bg" part="background" .radius=${b.cornerRadius}
        fill=${lift ? liftedBandFill(lift) : cssColor(b.backgroundColor, 'transparent')} stroke=${b.strokeColor ? cssColor(b.strokeColor) : 'transparent'} stroke-width=${b.strokeWidth}
        style=${inset}></nc-shape>${lift ? html`<nc-shape class="bg" .radius=${b.cornerRadius} fill=${liftedCoreFill(lift)} style="${inset};clip-path:inset(0 5.8px)"></nc-shape>` : nothing}` : nothing;
    return html`${bg}<div class="content" part="content"><slot></slot></div>`;
  }
}
define('nc-collection-view-cell', NCCollectionViewCell);
declare global { interface HTMLElementTagNameMap { 'nc-collection-view-cell': NCCollectionViewCell } }
