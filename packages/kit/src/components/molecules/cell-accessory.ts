/**
 * NCCellAccessory (NCCellAccessory.h) — data + rendering.
 * Types: disclosureIndicator, outlineDisclosure, checkmark, detail, delete, insert,
 * reorder, multiselect, popUpMenu, label, customView.
 */
import { html, nothing, type TemplateResult } from 'lit';
import { cssColor, type NCColor } from '../../foundation/color.js';
import { fontDeclarations } from '../shared.js';
import type { NCMenu } from '../../foundation/menu.js';
import '../atoms/image-view.js';

export type NCCellAccessoryType =
  | 'disclosureIndicator' | 'outlineDisclosure' | 'checkmark' | 'detail' | 'delete' | 'insert'
  | 'reorder' | 'multiselect' | 'popUpMenu' | 'label' | 'customView';
export type NCCellAccessoryDisplayedState = 'always' | 'whenEditing' | 'whenNotEditing';
export type NCCellAccessoryPlacement = 'leading' | 'trailing';

export interface NCCellAccessory {
  type: NCCellAccessoryType;
  displayed?: NCCellAccessoryDisplayedState;
  isHidden?: boolean;
  tintColor?: string | NCColor | null;
  reservedLayoutWidth?: number;
  /** label */
  text?: string;
  /** What assistive technology reads for the accessory (a delete control's "Remove …"); it then reads as a button. */
  accessibilityLabel?: string;
  font?: string;
  /** delete / insert / multiselect */
  backgroundColor?: string | NCColor | null;
  /** outlineDisclosure */
  style?: 'automatic' | 'header' | 'cell';
  /** popUpMenu: tapping the cell shows the menu; a single-selection menu shows its selected element. */
  menu?: NCMenu;
  /** popUpMenu(_:selectedElementDidChangeHandler:) */
  selectedElementDidChangeHandler?: (menu: NCMenu) => void;
  /** customView */
  view?: HTMLElement;
  placement?: NCCellAccessoryPlacement;
  actionHandler?: () => void;
}

type Options = Omit<Partial<NCCellAccessory>, 'type'>;
/** NCCellAccessory's factory methods: `NCCellAccessory.disclosureIndicator()`, `.label('3')`, `.popUpMenu(menu)`, … */
export const NCCellAccessory = {
  disclosureIndicator: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'disclosureIndicator' }),
  outlineDisclosure: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'outlineDisclosure' }),
  checkmark: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'checkmark' }),
  detail: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'detail' }),
  delete: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'delete' }),
  insert: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'insert' }),
  reorder: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'reorder' }),
  multiselect: (o: Options = {}): NCCellAccessory => ({ ...o, type: 'multiselect' }),
  label: (text: string, o: Options = {}): NCCellAccessory => ({ ...o, type: 'label', text }),
  popUpMenu: (menu: NCMenu, o: Options = {}): NCCellAccessory => ({ ...o, type: 'popUpMenu', menu }),
  customView: (view: HTMLElement, o: Options = {}): NCCellAccessory => ({ ...o, type: 'customView', view }),
};

/** Where UIKit places each accessory and when it shows it by default. */
export const accessoryDefaults: Record<NCCellAccessoryType, { placement: NCCellAccessoryPlacement; displayed: NCCellAccessoryDisplayedState }> = {
  disclosureIndicator: { placement: 'trailing', displayed: 'always' },
  outlineDisclosure: { placement: 'trailing', displayed: 'always' },
  checkmark: { placement: 'trailing', displayed: 'always' },
  detail: { placement: 'trailing', displayed: 'always' },
  delete: { placement: 'leading', displayed: 'whenEditing' },
  insert: { placement: 'leading', displayed: 'whenEditing' },
  reorder: { placement: 'trailing', displayed: 'whenEditing' },
  multiselect: { placement: 'leading', displayed: 'whenEditing' },
  popUpMenu: { placement: 'trailing', displayed: 'always' },
  label: { placement: 'trailing', displayed: 'always' },
  customView: { placement: 'trailing', displayed: 'always' },
};

export function parseAccessories(value: string | null): NCCellAccessory[] {
  if (!value) return [];
  return value.split(/[\s,]+/).filter(Boolean).map((t) => {
    const [type, arg] = t.split(':');
    return type === 'label' ? { type: 'label', text: decodeURIComponent(arg ?? '') } : { type: type as NCCellAccessoryType };
  });
}

export function isAccessoryVisible(a: NCCellAccessory, editing: boolean): boolean {
  if (a.isHidden) return false;
  const d = a.displayed ?? accessoryDefaults[a.type].displayed;
  return d === 'always' || (d === 'whenEditing' ? editing : !editing);
}

export function renderAccessory(a: NCCellAccessory, state: { selected: boolean; expanded: boolean; foreground?: string}): TemplateResult | typeof nothing {
  const fg = state.foreground;
  const tint = (fallback: string) => fg ?? cssColor(a.tintColor ?? fallback);
  const sym = (name: string, size: number, weight: string, color: string, extra = '') =>
    html`<nc-image-view .image=${name} point-size=${size} symbol-weight=${weight} tint-color=${color} style=${extra}></nc-image-view>`;
  // probe (list-accessories): the disclosure chevron is centred in a fixed box and the detail button is a square
  // control; accessory spacing is measured between those boxes.
  const box = a.type === 'disclosureIndicator' || a.type === 'outlineDisclosure' || a.type === 'popUpMenu' ? 'var(--nc-m-disclosure-accessory-width)'
    : a.type === 'detail' ? 'var(--nc-m-detail-accessory-size)'
    // probe (list-inset-grouped): the 19 pt checkmark image sits at 328.5 in a 350 pt cell, 2.5 pt in from the edge: centred in a 24 pt box
    : a.type === 'checkmark' ? '24px' : null;
  const onWhite = (symbol: unknown) => html`<span style="position:relative;display:inline-flex"><span style="position:absolute;left:50%;top:50%;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;border-radius:50%;background:#fff"></span>${symbol}</span>`;
  const wrap = (content: unknown, cls = '') => html`<span class="accessory ${cls}" part="accessory" data-accessory=${a.type} ?data-action=${!!a.actionHandler}
      role=${a.accessibilityLabel ? 'button' : nothing} aria-label=${a.accessibilityLabel ?? nothing} style=${(a.reservedLayoutWidth ? `min-width:${a.reservedLayoutWidth}px` : box ? `min-width:${box};justify-content:center` : '')
        // A pop-up menu's value sits 5 pt nearer its ⌃⌄ than a disclosure's text does (iOS 18: a Form's menu Picker).
        + (a.type === 'popUpMenu' ? ';margin-inline-start:-5px' : '')}
      @click=${(e: Event) => { if (a.actionHandler) { e.stopPropagation(); a.actionHandler(); } }}>${content}</span>`;
  switch (a.type) {
    case 'disclosureIndicator': return wrap(sym('chevron.forward', 14, 'semibold', tint('tertiaryLabel')));
    case 'outlineDisclosure': return wrap(sym('chevron.forward', 14, 'semibold', tint(a.style === 'header' ? 'tint' : 'tint'),
      `transition: transform 0.25s; transform: rotate(${state.expanded ? 90 : 0}deg)`), 'outline');
    case 'checkmark': return wrap(sym('checkmark', 17, 'semibold', tint('tint')));
    case 'detail': return wrap(sym('info.circle', 22, 'regular', tint('tint')));
    // UIKit draws the − and + of its editing controls white, not as cut-outs showing the row (dark in dark mode): a white
    // disc sits under the symbol, as under multiselect's checkmark.
    case 'delete': return wrap(onWhite(sym('minus.circle.fill', 22, 'regular', cssColor(a.backgroundColor ?? 'systemRed'))));
    case 'insert': return wrap(onWhite(sym('plus.circle.fill', 22, 'regular', cssColor(a.backgroundColor ?? 'systemGreen'))));
    case 'reorder': return wrap(sym('line.3.horizontal', 22, 'light', tint('tertiaryLabel')), 'reorder');
    // UIKit draws the selected circle's checkmark white (215-255 on the tint in the probe), not as a cut-out showing the row: a white disc sits under the symbol's knocked-out check
    case 'multiselect': return wrap(state.selected
      ? html`<span style="position:relative;display:inline-flex"><span style="position:absolute;left:50%;top:50%;width:17px;height:17px;margin:-8.5px 0 0 -8.5px;border-radius:50%;background:#fff"></span>${sym('checkmark.circle.fill', 22, 'regular', cssColor(a.backgroundColor ?? 'tint'))}</span>`
      : sym('circle', 22, 'regular', tint('tertiaryLabel')), 'multiselect');
    // iOS 18: the pop-up accessory draws only its chevrons; the app shows the selection (e.g. as secondaryText).
    case 'popUpMenu': return wrap(sym('chevron.up.chevron.down', 13, 'medium', tint('secondaryLabel')));
    case 'label': return wrap(html`<span style="${fontDeclarations(a.font ?? 'body')};color:${fg ?? cssColor(a.tintColor ?? 'secondaryLabel')}">${a.text}</span>`);
    case 'customView': return wrap(a.view ?? nothing);
  }
}
