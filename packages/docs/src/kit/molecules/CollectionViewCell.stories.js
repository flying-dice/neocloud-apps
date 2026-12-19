import { html } from 'lit';
import { UIBackgroundConfiguration } from '@neocloud/uikit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-collection-view-cell>`: UICollectionViewCell, a free-form cell for a collection view's grid or cards: its
 * children are its content (its `contentView`), and its `backgroundConfiguration` draws the fill behind them.
 * It highlights while pressed and is selected when tapped.
 *
 * **In an app, use `<nc-row>`** for anything that is a row in a list: it has the list's metrics, separators,
 * accessories and selection built in. Use this element for content that is not a row: a grid of cards (pinned notes,
 * a dashboard of servers), where you lay out the content yourself. For a row with custom content inside a list, use
 * `<ui-collection-view-list-cell>` instead, which keeps the list's look.
 *
 * | Attribute | |
 * | --- | --- |
 * | `selected` | drawn selected; set when tapped |
 * | `highlighted` | drawn pressed (content at 85%) |
 * | `lifted` | drawn as a drag preview |
 *
 * Properties: `backgroundConfiguration` (a UIBackgroundConfiguration: `backgroundColor`, `cornerRadius`,
 * `strokeColor`, `strokeWidth`, `backgroundInsets`; `UIBackgroundConfiguration.listCell()` for a list's fill, `.clear()`
 * for none; `updated(state)` gives the pressed or selected fill), `contentConfiguration` (a UIContentConfiguration that
 * makes the content view), `configurationUpdateHandler` ((cell, state) => …, to restyle for a state).
 *
 * Event: `didSelectItem` ({ cell }) when tapped. In a `<ui-collection-view>` a long press asks the list for a context menu.
 */
export default {
  title: 'UI Kit/Molecules/CollectionViewCell',
  tags: ['autodocs'],
};

/** A card's background: the grouped cell fill, with rounded corners. */
const card = () => {
  const background = UIBackgroundConfiguration.listCell();
  background.cornerRadius = 12;
  return background;
};

/** Restyles the card for its state: systemGray4 while pressed or selected (UIBackgroundConfiguration.updated(for:)). */
const followState = (cell, state) => { cell.backgroundConfiguration = card().updated(state); };

/** One server card: a symbol, its name and its state. */
const server = (name, detail, symbol, { selected = false } = {}) => html`
  <ui-collection-view-cell .backgroundConfiguration=${card()} .configurationUpdateHandler=${followState} ?selected=${selected} style="width:177px">
    <div style="display:grid;gap:4px;padding:12px;justify-items:start">
      <ui-image-view image=${symbol} point-size="22" tint-color="tintColor"></ui-image-view>
      <ui-label font="headline" text=${name}></ui-label>
      <ui-label font="subheadline" text-color="secondaryLabel" text=${detail}></ui-label>
    </div>
  </ui-collection-view-cell>`;

/** A grid of cards, as a dashboard of servers shows them. Tap one to select it. */
export const Cards = {
  render: (args, context) => panel(html`
    <div style="display:grid;grid-template-columns:repeat(2,177px);gap:16px">
      ${server('vos-dev', 'Running · 12 apps', 'server.rack')}
      ${server('vos-staging', 'Running · 9 apps', 'server.rack')}
      ${server('build-01', 'Idle', 'cpu')}
      ${server('dns', '3 zones', 'globe')}
    </div>`, { appearance: appearanceOf(context) }),
};

/**
 * `selected`: the cell does not restyle its background by itself. Its `configurationUpdateHandler` sets
 * `backgroundConfiguration` to `base.updated(state)`, which turns the fill systemGray4 while pressed or selected.
 */
export const Selected = {
  render: (args, context) => panel(html`
    <div style="display:grid;grid-template-columns:repeat(2,177px);gap:16px">
      ${server('vos-dev', 'Running · 12 apps', 'server.rack', { selected: true })}
      ${server('vos-staging', 'Running · 9 apps', 'server.rack')}
    </div>`, { appearance: appearanceOf(context) }),
};

/** An outlined card: `strokeColor` and `strokeWidth` on a clear fill, on the white ground. */
export const Outlined = {
  render: (args, context) => {
    const outline = UIBackgroundConfiguration.clear();
    outline.cornerRadius = 12;
    outline.strokeColor = 'separator';
    outline.strokeWidth = 1;
    return panel(html`
      <ui-collection-view-cell .backgroundConfiguration=${outline} style="width:370px">
        <div style="display:grid;gap:4px;padding:12px 16px">
          <ui-label font="headline" text="Release notes"></ui-label>
          <ui-label font="subheadline" text-color="secondaryLabel" text="Edited yesterday · Notes"></ui-label>
        </div>
      </ui-collection-view-cell>`, { appearance: appearanceOf(context), ground: 'plain' });
  },
};
