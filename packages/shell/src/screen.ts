import { UIViewController, UIBarButtonItem, UISearchBar, menu, action } from '@neocloud/uikit';
import { css, type PropertyValues } from 'lit';
import { canDictate, dictate } from '@neocloud/uikit/patterns/dictation.js';
import { define } from './define.js';

/**
 * <nc-screen>: one screen in an <nc-stack>: its bar (title, back button, <nc-bar-item>s, <nc-search>), its ground and
 * its content (the children). `title`; `ground`: grouped (the grey of Settings and of lists of lists, the default) or
 * plain (white: a list of messages, a page of text); `large-title` asks for a large title in a stack with bar="large".
 * When it comes on top it focuses its `[autofocus]` element (a new note's text), straight after the tap that opened
 * it, so iOS brings the keyboard up (an element can't take focus while its screen is still hidden).
 */
export class NCScreen extends UIViewController {
  // The house look: the search field sits clear of the bar on the page's ground, under the bar's edge, not tucked up
  // against it, with the list's first header close under it.
  static override styles = [UIViewController.styles, css`:host { --ui-search-lift: 0px; --ui-search-after: -10px; }`];
  static override properties = { ...UIViewController.properties, ground: { reflect: true }, largeTitle: { type: Boolean, attribute: 'large-title' } };
  ground: 'grouped' | 'plain' = 'grouped';
  largeTitle = false;
  #shown = new MutationObserver(() => {
    if (!this.hasAttribute('data-visible')) return;
    const field = this.querySelector('[autofocus]') as HTMLElement | null;
    if (field && !field.contains(document.activeElement)) field.focus();
  });

  override connectedCallback() {
    super.connectedCallback();
    this.#shown.observe(this, { attributes: true, attributeFilter: ['data-visible'] });
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#shown.disconnect();
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('ground')) this.viewBackgroundColor = this.ground === 'plain' ? 'systemBackground' : 'systemGroupedBackground';
    if (changed.has('largeTitle')) this.largeTitleDisplayMode = this.largeTitle ? 'always' : 'never';
    super.willUpdate(changed);
  }
}

/**
 * <nc-bar-item>: a button in its screen's bar. `placement`: trailing (the default), leading, or toolbar (the stack's
 * bottom toolbar, shown when the stack has `toolbar`). As ui-bar-button-item otherwise: `system-item` (add, edit,
 * done, compose, trash, …), `title`, `image` (an SF Symbol name), `prominent`, `disabled`. A tap fires `click`.
 *
 * With <nc-action> children it is a pull-down instead (Mail's ⋯): a tap opens the menu, and the chosen action fires
 * `select`. Actions are rebuilt whenever they change.
 */
export class NCBarItem extends UIBarButtonItem {
  static override properties = { ...UIBarButtonItem.properties, placement: { reflect: true }, prominent: { type: Boolean } };
  placement: 'leading' | 'trailing' | 'toolbar' = 'trailing';
  prominent = false;
  // Rebuilt when its actions change, not when the item itself does (setting the menu updates the item's own
  // attributes, which would otherwise rebuild it again, without end).
  #actions = new MutationObserver((records) => { if (records.some((record) => record.target !== this || record.type === 'childList')) this.#buildMenu(); });

  override connectedCallback() {
    super.connectedCallback();
    this.#actions.observe(this, { childList: true, subtree: true, attributes: true });
    this.#buildMenu();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#actions.disconnect();
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('placement')) this.slot = `${this.placement}-items`;
    if (changed.has('prominent')) this.itemStyle = this.prominent ? 'done' : 'plain';
    super.willUpdate(changed);
  }
  #buildMenu() {
    const actions = [...this.children].filter((child) => child instanceof NCAction) as NCAction[];
    this.menu = actions.length ? menu({ title: this.getAttribute('menu-title') ?? '', children: actions.map((a) => a.element()) }) : null;
  }
}

/**
 * <nc-action>: one item of a bar item's pull-down (or, with <nc-action> children of its own, a submenu). `title`,
 * `symbol` (an SF Symbol name), `subtitle`; `checked` marks the current choice; `destructive` draws it in red;
 * `disabled`. A submenu takes `single` (one of its items is checked) or `inline` (its items sit in the menu itself,
 * set apart by a separator). Choosing it fires `select` on it. It draws nothing itself.
 */
export class NCAction extends HTMLElement {
  connectedCallback() { this.style.display = 'none'; }
  /** The kit menu element this describes. */
  element(): ReturnType<typeof menu> | ReturnType<typeof action> {
    const children = [...this.children].filter((child) => child instanceof NCAction) as NCAction[];
    const title = this.getAttribute('title') ?? '';
    const subtitle = this.getAttribute('subtitle') ?? undefined;
    const image = this.getAttribute('symbol') ?? undefined;
    if (children.length || this.hasAttribute('inline')) {
      const options = [this.hasAttribute('inline') ? 'displayInline' : null, this.hasAttribute('single') ? 'singleSelection' : null].filter(Boolean) as never[];
      return menu({ title, subtitle, image, options, children: children.map((child) => child.element()) });
    }
    const attributes = [this.hasAttribute('destructive') ? 'destructive' : null, this.hasAttribute('disabled') ? 'disabled' : null].filter(Boolean) as never[];
    return action({ title, subtitle, image, identifier: this.id || title, state: this.hasAttribute('checked') ? 'on' : 'off', attributes,
      handler: () => this.dispatchEvent(new CustomEvent('select', { bubbles: true, composed: true })) });
  }
}

/**
 * <nc-search>: the screen's search field, under its title. `placeholder`. Fires `search` ({ text }) as the text
 * changes; its microphone dictates into it where the browser can.
 */
export class NCSearch extends UISearchBar {
  override connectedCallback() {
    this.slot = 'search';
    super.connectedCallback();
    this.showsBookmarkButton = canDictate();
    this.addEventListener('textDidChange', this.#changed);
    this.addEventListener('bookmarkButtonClicked', this.#dictate);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('textDidChange', this.#changed);
    this.removeEventListener('bookmarkButtonClicked', this.#dictate);
  }
  #changed = (event: Event) => this.#tell((event as CustomEvent).detail?.text ?? this.text ?? '');
  #dictate = () => dictate({ onresult: (text: string) => { this.text = text; this.#tell(text); } } as never);
  #tell(text: string) { this.dispatchEvent(new CustomEvent('search', { bubbles: true, composed: true, detail: { text } })); }
}

define('nc-screen', NCScreen);
define('nc-action', NCAction);
define('nc-bar-item', NCBarItem);
define('nc-search', NCSearch);
