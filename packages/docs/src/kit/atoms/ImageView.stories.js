import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), ...options });
const caption = (text) => html`<ui-label font="caption1" text-color="secondaryLabel" text-alignment="center" number-of-lines="0" text=${text}></ui-label>`;
const tile = (image, text, attrs = {}) => html`<div style="display:grid;justify-items:center;align-content:start;gap:6px;min-width:0">
  <ui-image-view image=${image} point-size=${attrs.pointSize ?? 24} symbol-weight=${attrs.weight ?? 'regular'} symbol-scale=${attrs.scale ?? 'unspecified'}></ui-image-view>${caption(text)}</div>`;
const grid = (content, columns = 4) => html`<div style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:16px 8px;width:100%;align-items:start">${content}</div>`;

/** Bundled SF Symbols an app commonly needs (each checked against the kit's table). */
const USEFUL = ['plus', 'square.and.pencil', 'trash', 'folder', 'doc.text', 'gearshape', 'magnifyingglass', 'server.rack',
  'terminal', 'key', 'person.crop.circle', 'star.fill', 'checkmark.circle.fill', 'exclamationmark.triangle.fill', 'arrow.clockwise', 'ellipsis.circle'];

/**
 * `<ui-image-view>`: UIImageView, an SF Symbol (or a picture by URL). Symbols are template images: they take the tint
 * colour (inherited, as in UIKit) unless you give them one, and size and weight themselves like text.
 *
 * **Only the SF Symbols the kit bundles render.** Any other name draws nothing and logs a warning (`No symbol "…"`).
 * A few useful bundled names: `plus`, `square.and.pencil`, `trash`, `folder`, `doc.text`, `gearshape`, `magnifyingglass`,
 * `server.rack`, `terminal`, `key`, `person.crop.circle`, `star.fill`, `checkmark.circle.fill`,
 * `exclamationmark.triangle.fill`, `arrow.clockwise`, `ellipsis.circle`. The full list is in
 * `sfSymbolNames()` (from `@neocloud/uikit`), plus a few the kit draws from Framework7 Icons. To bundle another, add it to the kit's symbol list and re-extract.
 *
 * In a row, give the row its `symbol` (`<nc-row symbol="folder">`) instead of placing an image view yourself.
 *
 * | Attribute | |
 * | --- | --- |
 * | `image` | an SF Symbol name, or an image URL |
 * | `point-size` | the symbol's size in points |
 * | `text-style` | size the symbol to a text style instead (`body`, `headline`, `title2`…), to sit beside that text |
 * | `symbol-weight` | `ultraLight`, `thin`, `light`, `regular`, `medium`, `semibold`, `bold`, `heavy`, `black` |
 * | `symbol-scale` | `small`, `medium`, `large`: the symbol's size relative to its point size |
 * | `tint-color` | its colour: `tint` (the default), a colour name such as `secondaryLabel` or `systemRed`, or CSS |
 * | `highlighted-image`, `highlighted` | an image shown instead while highlighted |
 * | `content-mode` | for a picture: `scaleToFill` (default), `scaleAspectFit`, `scaleAspectFill`… |
 * | `rendering-mode` | `automatic`, `alwaysTemplate`, or `alwaysOriginal` (the symbol takes `currentColor`) |
 *
 * Give a meaningful image an `aria-label` (and `role="img"`); a decorative one needs neither.
 */
export default {
  title: 'UI Kit/Atoms/ImageView',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-image-view image=${args.image} point-size=${args.pointSize} symbol-weight=${args.weight}
    tint-color=${args.tintColor || ''} role="img" aria-label="Server"></ui-image-view>`, context),
  args: { image: 'server.rack', pointSize: 34, weight: 'regular', tintColor: '' },
  argTypes: {
    image: { control: 'select', options: USEFUL },
    weight: { control: 'select', options: ['ultraLight', 'thin', 'light', 'regular', 'medium', 'semibold', 'bold', 'heavy', 'black'] },
    tintColor: { control: 'select', options: ['', 'label', 'secondaryLabel', 'systemRed', 'systemGreen', 'systemOrange'] },
  },
};

export const Default = {};

/** A dozen and more of the bundled symbols an app uses most. */
export const UsefulSymbols = {
  render: (args, context) => frame(html`<div style="display:grid;grid-template-columns:1fr;gap:12px;width:100%">${USEFUL.map((name) => html`
    <div style="display:flex;align-items:center;gap:10px;min-width:0"><span style="display:flex;justify-content:center;width:28px;flex:none"><ui-image-view image=${name} point-size="22"></ui-image-view></span>
      <ui-label font="subheadline" text=${name} style="flex:1"></ui-label></div>`)}</div>`, context, { align: 'stretch' }),
};

export const Sizes = {
  render: (args, context) => frame(grid([13, 17, 22, 28].map((size) => tile('folder', `${size} pt`, { pointSize: size }))), context, { align: 'stretch' }),
};

export const Weights = {
  render: (args, context) => frame(grid(['ultraLight', 'light', 'regular', 'medium', 'semibold', 'bold', 'heavy', 'black']
    .map((weight) => tile('gearshape', weight, { weight, pointSize: 28 }))), context, { align: 'stretch' }),
};

/** Scales change a symbol's size against the same point size, as beside text of that size. */
export const Scales = {
  render: (args, context) => frame(grid(['small', 'medium', 'large'].map((scale) => tile('star.fill', scale, { scale, pointSize: 22 }))), context, { align: 'stretch' }),
};

/** Sized to a text style, so it matches the text beside it. */
export const BesideText = {
  render: (args, context) => frame(html`${['title2', 'headline', 'body', 'footnote'].map((style) => html`
    <div style="display:flex;align-items:center;gap:6px"><ui-image-view image="doc.text" text-style=${style}></ui-image-view><ui-label font=${style} text="Release notes"></ui-label></div>`)}`, context),
};

export const Colours = {
  render: (args, context) => frame(html`<div style="display:flex;gap:20px">
    <ui-image-view image="checkmark.circle.fill" point-size="28" tint-color="systemGreen"></ui-image-view>
    <ui-image-view image="exclamationmark.triangle.fill" point-size="28" tint-color="systemOrange"></ui-image-view>
    <ui-image-view image="xmark.circle.fill" point-size="28" tint-color="systemRed"></ui-image-view>
    <ui-image-view image="info.circle" point-size="28" tint-color="secondaryLabel"></ui-image-view>
    <ui-image-view image="heart.fill" point-size="28"></ui-image-view></div>`, context),
};
