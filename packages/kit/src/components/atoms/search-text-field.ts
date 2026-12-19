/**
 * <nc-search-text-field> — NCSearchTextField (NCSearchTextField.h)
 * 36 pt field, continuous 10 pt corners, tertiarySystemFill background, magnifyingglass
 * leftView, clearButtonMode = .whileEditing, placeholder "Search".
 */
import { html, css } from 'lit';
import { NCTextField } from './text-field.js';
import { define } from '../../foundation/view.js';

export class NCSearchTextField extends NCTextField {
  constructor() {
    super();
    this.placeholder = 'Search';
    this.clearButtonMode = 'whileEditing';
    this.returnKeyType = 'search';
    this.keyboardType = 'webSearch';
  }

  static override styles = [NCTextField.styles, css`
    :host { height: var(--nc-m-search-field-height); padding-inline: var(--nc-m-search-field-icon-leading) 8px; }
    .glass { display: flex; align-items: center; margin-inline-end: var(--nc-m-search-field-icon-text-spacing); }
    /* probe: UISearchBarTextFieldLabel color = placeholderText */
  `];

  protected override renderBorder() {
    return html`<nc-shape part="background" .radius=${10} fill="var(--nc-color-tertiary-system-fill)"></nc-shape>`;
  }

  protected override renderLeading() {
    return html`<span class="glass"><nc-image-view image="magnifyingglass" point-size="17" symbol-weight="regular" tint-color="secondaryLabel"></nc-image-view></span>`;
  }
}
define('nc-search-text-field', NCSearchTextField);
declare global { interface HTMLElementTagNameMap { 'nc-search-text-field': NCSearchTextField } }
