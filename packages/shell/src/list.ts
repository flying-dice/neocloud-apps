import { NCCollectionView, NCListSection, NCCollectionViewListCell, NCContextualAction, NCSwipeActionsConfiguration, parseAccessories } from '@neocloud/kit';
import type { PropertyValues } from 'lit';
import { iconTile, monogram } from '@neocloud/kit/patterns/icon-tile.js';
import { define } from './define.js';
import { adoptGlobalStyles } from './styles.js';

/**
 * <nc-list>: a list of <nc-section>s. `appearance`: insetGrouped (rounded groups on the grey ground: Settings, Mail's
 * mailboxes; the default), grouped, plain (edge to edge on white: Mail's messages) or sidebar. It flows with its
 * screen, which scrolls.
 */
export class NCList extends NCCollectionView {
  static override properties = { ...NCCollectionView.properties, appearance: {} };
  appearance: 'insetGrouped' | 'grouped' | 'plain' | 'sidebar' = 'insetGrouped';
  constructor() { super(); this.scrolls = false; }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('appearance')) this.listAppearance = this.appearance;
    super.willUpdate(changed);
  }
}

/**
 * <nc-section>: a group of rows, with an optional `header` and `footer`. Its last row draws no separator, whatever
 * the framework adds or takes away, except in a plain list, which draws one under its last row too (as iOS 18's). Its rows' swipe actions (<nc-action swipe> children of an <nc-row>) are handed to
 * the kit here.
 */
export class NCSection extends NCListSection {
  #rows = new MutationObserver(() => { this.#separators(); this.#swipes(); });
  override connectedCallback() {
    super.connectedCallback();
    this.#rows.observe(this, { childList: true, subtree: true });
    this.#separators();
    this.#swipes();
  }
  /** The swipe actions of the row being swiped, read when the swipe starts (so they follow the app's markup). */
  #swipes() {
    const rows = () => [...this.children].filter((child) => child instanceof NCCollectionViewListCell) as HTMLElement[];
    const hasSwipes = rows().some((row) => row.querySelector(':scope > nc-action[swipe]'));
    if (!hasSwipes) { if (this.listConfiguration) this.listConfiguration = null; return; }
    if (this.listConfiguration) return;
    const provide = (side: 'leading' | 'trailing') => (indexPath: { item: number }) => {
      const actions = [...(rows()[indexPath.item]?.querySelectorAll(`:scope > nc-action[swipe="${side}"]`) ?? [])] as HTMLElement[];
      if (!actions.length) return null;
      return new NCSwipeActionsConfiguration(actions.map((item) => {
        const contextual = new NCContextualAction(item.hasAttribute('destructive') ? 'destructive' : 'normal', item.getAttribute('title'),
          // On the action alone: it sits inside its row, whose own `select` means "open it", so a bubbling event would
          // open the row too (a menu's actions, in a bar item, still bubble).
          (_action, _view, done) => { item.dispatchEvent(new CustomEvent('select')); done(true); });
        if (item.getAttribute('symbol')) contextual.image = item.getAttribute('symbol');
        if (item.getAttribute('color')) contextual.backgroundColor = item.getAttribute('color');
        return contextual;
      }));
    };
    const list = this.closest('nc-list') as NCList | null;
    this.listConfiguration = { appearance: list?.appearance ?? 'insetGrouped', showsSeparators: true,
      leadingSwipeActionsConfigurationProvider: provide('leading'), trailingSwipeActionsConfigurationProvider: provide('trailing') } as never;
  }
  override disconnectedCallback() { super.disconnectedCallback(); this.#rows.disconnect(); }
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has('env') || changed.has('listConfiguration')) this.#separators();
  }
  #separators() {
    const rows = [...this.children].filter((child) => child instanceof NCCollectionViewListCell) as NCCollectionViewListCell[];
    const plain = this.sectionEnvironment.appearance === 'plain';
    rows.forEach((row, index) => { row.separatorHidden = !plain && index === rows.length - 1; });
  }
}

/** What a row's `accessory` names, as the kit's accessories. */
const ACCESSORIES: Record<string, string> = { chevron: 'disclosureIndicator', checkmark: 'checkmark', detail: 'detail', delete: 'delete', insert: 'insert' };

/**
 * A row the person can choose. The kit selects a tapped row, as UIKit does; the shell gives it back the selection the
 * app says it has (`current`) a frame later, and fires `select` for the app to act on.
 */
class ChoosableRow extends NCCollectionViewListCell {
  static override properties = { ...NCCollectionViewListCell.properties, current: { type: Boolean } };
  current = false;
  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('didSelectItem', this.#chosen);
    this.addEventListener('didDeselectItem', this.#chosen);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('didSelectItem', this.#chosen);
    this.removeEventListener('didDeselectItem', this.#chosen);
  }
  #chosen = (event: Event) => {
    if (event.target !== this) return;
    event.stopPropagation();
    requestAnimationFrame(() => { this.isSelected = this.current; });
    this.dispatchEvent(new CustomEvent('select', { bubbles: true, composed: true }));
  };
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('current')) this.isSelected = this.current;
    super.willUpdate(changed);
  }
}

/**
 * <nc-row>: a list row. `text`; then as needed `subtitle` (a second line) or `value` (trailing grey text: a count),
 * `symbol` (an SF Symbol in the tint, as Mail's mailboxes) or `symbol` with `tile` (a colour: Settings' white-on-colour
 * icon), or `image` (a URL); `accessory`: chevron, checkmark, detail, switch (with `on`; fires `change` { on }) or none;
 * `action` (the title in the tint: a button row), `destructive` (red), `disabled`, `current` (the open row).
 * A tap fires `select`. Swipe actions: <nc-action swipe="trailing"> (or "leading") children, each with `title`, `symbol`,
 * `destructive` or `color`, firing `select` on the action itself (it doesn't bubble, so the row's own `select` stays
 * quiet: listen on the action); a full swipe performs the first (outermost) one, as iOS does.
 */
export class NCRow extends ChoosableRow {
  static override properties = {
    ...ChoosableRow.properties, subtitle: {}, value: {}, symbol: {}, tile: {}, accessory: {}, on: { type: Boolean },
    action: { type: Boolean }, destructive: { type: Boolean }, disabled: { type: Boolean },
  };
  subtitle: string | null = null;
  value: string | null = null;
  symbol: string | null = null;
  tile: string | null = null;
  accessory: string | null = null;
  on = false;
  action = false;
  destructive = false;
  disabled = false;
  #switch: HTMLElement & { isOn?: boolean; disabled?: boolean } | null = null;

  protected override willUpdate(changed: PropertyValues) {
    this.configuration = this.subtitle ? 'subtitleCell' : this.value != null ? 'valueCell' : 'cell';
    this.secondaryText = this.subtitle ?? (this.value != null ? String(this.value) : null);
    if (this.symbol) this.image = this.tile ? iconTile(this.symbol, this.tile) : this.symbol;
    this.imageTintColor = this.symbol && !this.tile ? 'tintColor' : null;
    this.secondaryTextColor = this.subtitle ? 'secondaryLabel' : null;
    this.textColor = this.destructive ? 'systemRed' : this.disabled ? 'tertiaryLabel' : this.action ? 'tintColor' : null;
    // Only when the app uses `accessory`: a row without one keeps accessories set on it directly (a labelled ⊖).
    if (changed.has('accessory') && (this.accessory != null || changed.get('accessory') != null)) {
      this.accessories = parseAccessories(ACCESSORIES[this.accessory ?? ''] ?? null);
    }
    this.isSelectable = !this.disabled && this.accessory !== 'switch';
    // A disabled row says so to assistive technology, as a disabled button does.
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
    this.#syncSwitch();
    super.willUpdate(changed);
  }
  /** A switch row's switch, in the row's own light DOM (a framework gives the row no children). */
  #syncSwitch() {
    if (this.accessory !== 'switch') { this.#switch?.remove(); this.#switch = null; return; }
    if (!this.#switch) {
      this.#switch = document.createElement('nc-switch');
      this.#switch.slot = 'accessory';
      this.#switch.addEventListener('valueChanged', (event) => {
        event.stopPropagation();
        const on = (event as CustomEvent).detail?.isOn ?? this.#switch?.isOn ?? false;
        this.dispatchEvent(new CustomEvent('change', { bubbles: true, composed: true, detail: { on } }));
      });
      this.append(this.#switch);
    }
    this.#switch.isOn = this.on;
    this.#switch.disabled = this.disabled;
    this.#switch.setAttribute('aria-label', this.text ?? '');
  }
}

/**
 * <nc-section-index>: the A–Z index down the trailing edge of a lettered list, as iOS 18 Contacts: tap or drag along it
 * to jump to that letter's section (the <nc-section> whose `header` is the letter, or the next one after it). Wrap the
 * <nc-list> in it. `letters` (default A–Z and #, as one string or space-separated), `hide-index` (while searching).
 * The letters are a pointer shortcut: the list's own section headers are what assistive technology reads.
 */
export class NCSectionIndex extends HTMLElement {
  static observedAttributes = ['letters', 'hide-index'];
  #index: HTMLElement | null = null;
  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: 'open' });
      // Contacts' index: 11 pt semibold letters in the tint, 15 pt apart, centred down the trailing edge and staying in
      // view (50% + 54 pt, less half its 413 pt: centred between the list's top and the home indicator).
      root.innerHTML = `<style>
        :host { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 0; }
        .index { position: sticky; top: calc(50% - 152.5px); align-self: start; justify-self: end; display: grid; width: 18px; padding: 4px 0;
          touch-action: none; user-select: none; -webkit-user-select: none; cursor: default; }
        .index[hidden] { display: none; }
        span { display: block; height: 15px; font: 600 11px/15px var(--nc-font-family, system-ui); text-align: center; color: var(--nc-tint); }
      </style><slot></slot><div class="index" aria-hidden="true"></div>`;
      this.#index = root.querySelector('.index');
      this.#index!.addEventListener('pointerdown', this.#track);
      this.#index!.addEventListener('pointermove', this.#track);
    }
    this.#render();
  }
  attributeChangedCallback() { this.#render(); }
  get letters(): string[] {
    const given = this.getAttribute('letters');
    return given ? (given.includes(' ') ? given.split(/\s+/).filter(Boolean) : [...given]) : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'];
  }
  #render() {
    if (!this.#index) return;
    this.#index.hidden = this.hasAttribute('hide-index');
    this.#index.replaceChildren(...this.letters.map((letter) => Object.assign(document.createElement('span'), { textContent: letter })));
  }
  /** Jump to a letter's section: dispatches `jump` ({ letter }), which an app can cancel to scroll itself. */
  jump(letter: string) {
    if (!this.dispatchEvent(new CustomEvent('jump', { cancelable: true, detail: { letter } }))) return;
    const sections = [...this.querySelectorAll('nc-section[header]')] as HTMLElement[];
    const at = sections.find((section) => (section.getAttribute('header') ?? '') >= letter) ?? sections.at(-1);
    at?.scrollIntoView({ block: 'start' });
  }
  #track = (event: PointerEvent) => {
    const index = event.currentTarget as HTMLElement;
    if (event.type === 'pointerdown') index.setPointerCapture(event.pointerId);
    else if (!index.hasPointerCapture(event.pointerId)) return;
    const box = index.getBoundingClientRect();
    const letters = this.letters;
    const letter = letters[Math.floor(((event.clientY - box.top) / box.height) * letters.length)];
    if (letter) this.jump(letter);
  };
}

/**
 * <nc-message-row>: a message in a mailbox, as Mail lists it (or a conversation, as Messages does): the sender's
 * picture, their name in bold with the `time` on its line, and the `subtitle` beneath. `name` (the sender),
 * `subject` (a bold second line, Mail's), `subtitle` (the preview), `time`, `avatar` (a URL, or a name whose
 * initials are drawn), `lines` (2: the preview always takes two lines, as Mail's), `unread` (the blue dot), `chevron`,
 * `current`. A tap fires `select`.
 */
export class NCMessageRow extends ChoosableRow {
  static override properties = {
    ...ChoosableRow.properties, name: {}, subject: {}, subtitle: {}, time: {}, avatar: {}, lines: { type: Number }, unread: { type: Boolean }, chevron: { type: Boolean },
  };
  /** The sender (not the cell's `text`, which the kit would draw as a label of its own). */
  name: string | null = null;
  subject: string | null = null;
  subtitle: string | null = null;
  time: string | null = null;
  avatar: string | null = null;
  lines = 1;
  unread = false;
  chevron = false;
  #body: HTMLElement | null = null;

  override connectedCallback() {
    adoptGlobalStyles();
    super.connectedCallback();
  }
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // The row's content in its own light DOM (a framework gives the row no children), styled by the shell's sheet.
    if (!this.#body) {
      this.#body = document.createElement('span');
      this.#body.className = 'nc-message';
      this.#body.innerHTML = '<span class="nc-dot" aria-label="Unread"></span><img class="nc-avatar" alt="" width="40" height="40">'
        + '<span class="nc-from"></span><span class="nc-time"><span></span><nc-image-view image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view></span>'
        + '<span class="nc-subject"></span><span class="nc-preview"></span>';
      this.append(this.#body);
    }
    const body = this.#body;
    const pick = (selector: string) => body.querySelector(selector) as HTMLElement;
    body.classList.toggle('two', this.lines === 2);
    body.classList.toggle('has-subject', !!this.subject);
    pick('.nc-dot').hidden = !this.unread;
    const picture = this.avatar ?? this.name ?? '';
    (pick('.nc-avatar') as HTMLImageElement).src = /^(data:|https?:|\/|\.)/.test(picture) ? picture : monogram(picture, 40);
    pick('.nc-from').textContent = this.name ?? '';
    pick('.nc-time span').textContent = this.time ?? '';
    pick('.nc-time nc-image-view').hidden = !this.chevron;
    pick('.nc-subject').textContent = this.subject ?? '';
    pick('.nc-subject').hidden = !this.subject;
    pick('.nc-preview').textContent = this.subtitle ?? '';
    this.setAttribute('aria-label', [this.unread ? 'Unread' : '', this.name, this.subject, this.time].filter(Boolean).join(', '));
  }
}

/**
 * <nc-content>: a page of text on its screen (a message, an article, a note): the system's body type and colours,
 * inset from the screen's edges and kept to a readable width. Style the children with plain HTML: h1, h2, p, ul,
 * a, hr, `.nc-meta` for a line of secondary text (a date, who it's to; `.nc-meta.center` for Notes' date over a
 * note), and a textarea for text the person edits (a note), which takes the page's type and grows as they type.
 */
export class NCContent extends HTMLElement {
  connectedCallback() { adoptGlobalStyles(); }
}

define('nc-list', NCList);
define('nc-section', NCSection);
define('nc-row', NCRow);
define('nc-message-row', NCMessageRow);
define('nc-content', NCContent);
define('nc-section-index', NCSectionIndex);
