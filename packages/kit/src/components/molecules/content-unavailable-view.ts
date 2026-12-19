/**
 * <nc-content-unavailable-view> — NCContentUnavailableView.
 *
 *   const view = new NCContentUnavailableView(NCContentUnavailableConfiguration.search());
 *   collectionView.backgroundView = view;
 *
 * `configuration` takes a NCContentUnavailableConfiguration (UIKit), or in markup one of the system presets
 * (`configuration="empty | loading | search"`) with the content as attributes.
 */
import { html, css, nothing, type PropertyValues } from 'lit';
import { NCView, define, closestComposed } from '../../foundation/view.js';
import { fontDeclarations, wrappingLineCSS } from '../shared.js';
import { cssColor } from '../../foundation/color.js';
import '../atoms/image-view.js';
import '../atoms/button.js';
import '../atoms/activity-indicator-view.js';
import type { NCContentUnavailableConfiguration } from './content-unavailable-configuration.js';

export class NCContentUnavailableView extends NCView {
  static override properties = {
    ...NCView.properties,
    configuration: {},
    image: {},
    text: {},
    secondaryText: { attribute: 'secondary-text' },
    buttonTitle: { attribute: 'button-title' },
    buttonStyle: { attribute: 'button-style' },
    secondaryButtonTitle: { attribute: 'secondary-button-title' },
    alignment: {},
  };
  configuration: 'empty' | 'loading' | 'search' | NCContentUnavailableConfiguration = 'empty';
  image: string | null = null;
  text: string | null = null;
  secondaryText: string | null = null;
  buttonTitle: string | null = null;
  /** The button's NCButton.Configuration style. */
  buttonStyle: 'plain' | 'filled' | 'tinted' | 'gray' = 'plain';
  secondaryButtonTitle: string | null = null;
  alignment: 'center' | 'natural' = 'center';

  /** NCContentUnavailableView(configuration:) */
  constructor(configuration?: NCContentUnavailableConfiguration) {
    super();
    if (configuration) this.configuration = configuration;
  }

  static override styles = [NCView.baseStyles, css`
    :host { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; text-wrap: pretty; padding: var(--nc-m-layout-margin-horizontal);
    padding-top: calc(var(--nc-m-layout-margin-horizontal) + 7px);
    }
    /* probe (Projects search-empty, iPad): inside a view controller whose navigation-bar search controller is presenting full screen, the block centres
       3.5 pt higher than the 7 px of top padding puts it (standalone and popover-hosted views, probe content-unavailable, keep the 7 px) */
    :host([in-search-presentation]) { padding-top: var(--nc-m-layout-margin-horizontal); }
    :host([alignment=natural]) { align-items: flex-start; text-align: start; }
    .img { margin-bottom: calc(var(--nc-m-content-unavailable-image-to-text) + 0.83px); }
    .sec { margin-top: calc(var(--nc-m-content-unavailable-text-to-secondary) + 0.33px); }
    .btn { margin-top: calc(var(--nc-m-content-unavailable-text-to-button) + 0.33px); display: flex; flex-direction: column; gap: 8px; align-items: center; }
  `];

  #host: HTMLElement | null = null;
  #sync = () => { this.requestUpdate(); };
  override connectedCallback() {
    super.connectedCallback();
    // The view controller whose content area hosts this view (the view is in its shadow root, as a sibling of the search bar).
    const root = this.getRootNode();
    this.#host = root instanceof ShadowRoot && 'navigationSearchController' in root.host ? root.host as unknown as HTMLElement : null;
    for (const t of ['textDidBeginEditing', 'cancelButtonClicked']) this.#host?.addEventListener(t, this.#sync);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    for (const t of ['textDidBeginEditing', 'cancelButtonClicked']) this.#host?.removeEventListener(t, this.#sync);
  }
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const sc = (this.#host as (HTMLElement & { navigationSearchController?: { isActive: boolean; hidesNavigationBarDuringPresentation: boolean } | null }) | null)?.navigationSearchController;
    this.toggleAttribute('in-search-presentation', !!sc && sc.isActive && sc.hidesNavigationBarDuringPresentation && !closestComposed(this, 'nc-popover'));
  }

  protected override render() {
    const cfg = typeof this.configuration === 'object' ? this.configuration : null;
    const kind = cfg ? cfg.kind : this.configuration;
    const isSearch = kind === 'search';
    const isLoading = kind === 'loading';
    const text = (cfg ? cfg.text : this.text) ?? (isSearch ? 'No Results' : isLoading ? 'Loading…' : null);
    const image = (cfg ? cfg.image : this.image) ?? (isSearch ? 'magnifyingglass' : null);
    const secondaryText = cfg ? cfg.secondaryText : this.secondaryText;
    const buttonTitle = cfg ? cfg.button.title : this.buttonTitle;
    const buttonStyle = cfg ? cfg.button.style : this.buttonStyle;
    const tapped = () => {
      const a = cfg?.buttonProperties.primaryAction;
      if (a) a.handler?.(a);
      else this.dispatchEvent(new CustomEvent('buttonTapped', { bubbles: true, composed: true }));
    };
    return html`
      ${isLoading ? html`<nc-activity-indicator-view class="img" indicator-style="medium"></nc-activity-indicator-view>` : nothing}
      ${image && !isLoading ? html`<nc-image-view class="img" part="image" .image=${image} point-size="48" tint-color="secondaryLabel"></nc-image-view>` : nothing}
      ${text ? html`<div part="text" style="${fontDeclarations(cfg?.textProperties.font ?? (isLoading ? 'body' : 'title2.emphasized'))};color:${cssColor(cfg?.textProperties.color, `var(--nc-color-${isLoading ? 'secondary-label' : 'label'})`)}">${text}</div>` : nothing}
      ${secondaryText ? html`<div class="sec" part="secondary-text" style="${this.traitCollection.horizontalSizeClass === 'regular' ? '' : 'max-width:342px;'}${fontDeclarations(cfg?.secondaryTextProperties.font ?? 'subheadline')};color:${cssColor(cfg?.secondaryTextProperties.color, 'var(--nc-color-secondary-label)')}"><div style="${wrappingLineCSS(cfg?.secondaryTextProperties.font ?? 'subheadline', this.traitCollection)}">${secondaryText}</div></div>` : nothing}
      ${buttonTitle || this.secondaryButtonTitle ? html`<div class="btn" style=${buttonTitle && buttonStyle !== 'plain' ? 'margin-top:var(--nc-m-content-unavailable-text-to-filled-button)' : nothing}>
        ${buttonTitle ? html`<nc-button configuration=${buttonStyle} .title=${buttonTitle} @primaryActionTriggered=${tapped}></nc-button>` : nothing}
        ${this.secondaryButtonTitle ? html`<nc-button configuration="plain" button-size="small" .title=${this.secondaryButtonTitle}></nc-button>` : nothing}</div>` : nothing}
      <slot></slot>`;
  }
}
define('nc-content-unavailable-view', NCContentUnavailableView);
declare global { interface HTMLElementTagNameMap { 'nc-content-unavailable-view': NCContentUnavailableView } }
