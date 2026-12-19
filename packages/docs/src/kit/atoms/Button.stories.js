import { html } from 'lit';
import { NCMenu, NCMenuAction } from '@neocloud/kit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), ...options });
const row = (content) => html`<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">${content}</div>`;
const caption = (text) => html`<nc-label font="footnote" text-color="secondaryLabel" text=${text}></nc-label>`;

/**
 * `<nc-button>`: NCButton with a NCButton.Configuration, the button inside a screen's content (Save, New Note,
 * Connect). Give it a `configuration` (a style) and a `title`; the rest is optional. Without a `configuration` it is the
 * legacy NCButton(type:): a plain tinted title, or a close, info or add button.
 *
 * For a button in a screen's bar or toolbar use the shell's `<nc-bar-item>`, and for a button in a list use a row
 * (`<nc-row action>`): those place and size themselves as UIKit's do.
 *
 * | Attribute | |
 * | --- | --- |
 * | `configuration` | the style: `plain`, `tinted`, `gray`, `filled`, `borderless`, `bordered`, `borderedTinted`, `borderedProminent`. Leave it out for the legacy button |
 * | `title`, `subtitle` | the title, and a smaller second line under it |
 * | `image` | an SF Symbol (one the kit bundles) |
 * | `image-placement` | `leading` (default), `trailing`, `top`, `bottom` |
 * | `image-padding`, `title-padding` | points between the image and the titles, and between title and subtitle |
 * | `title-alignment` | `automatic`, `leading`, `center`, `trailing` |
 * | `button-size` | `mini`, `small`, `medium` (default), `large` |
 * | `corner-style` | `dynamic` (default, follows the size), `fixed`, `small`, `medium`, `large`, `capsule` |
 * | `base-foreground-color`, `base-background-color` | override the style's colours (a colour name such as `systemGreen`, or CSS) |
 * | `content-insets` | padding in points: `"14"`, `"10 20"` or `"top leading bottom trailing"` |
 * | `symbol-point-size`, `symbol-weight`, `symbol-scale` | the image's symbol configuration |
 * | `shows-activity-indicator` | a spinner in place of the image, while the action runs |
 * | `indicator` | `popup` adds the ⌃⌄ chevron of a pop-up button; `automatic`, `none` |
 * | `button-role` | `normal`, `primary` or `cancel` (bold title), `destructive` (red) |
 * | `disabled` | dimmed, doesn't respond (also `is-enabled="false"`) |
 * | `selected`, `changes-selection-as-primary-action` | a toggle button: selected configuration buttons fill with the tint |
 * | `shows-menu-as-primary-action` | with the `menu` property (a `NCMenu`), a tap opens the menu |
 * | `button-type` | legacy only: `system` (default), `custom`, `close`, `detailDisclosure`, `infoLight`, `infoDark`, `contactAdd` |
 * | `font` | legacy only: the title's font (`body`, `system:15:semibold`) |
 *
 * Events: `primaryActionTriggered` on a tap or Return/Space (or set `primaryAction` to a `NCMenuAction`), and the
 * touch events `touchDown`, `touchUpInside`, `touchUpOutside`, `touchCancel`.
 */
export default {
  title: 'NC Kit/Atoms/Button',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<nc-button configuration=${args.configuration} title=${args.title} image=${args.image || ''}
    button-size=${args.buttonSize} ?disabled=${args.disabled}></nc-button>`, context),
  args: { configuration: 'filled', title: 'New Note', image: '', buttonSize: 'medium', disabled: false },
  argTypes: {
    configuration: { control: 'select', options: ['plain', 'tinted', 'gray', 'filled', 'borderless', 'bordered', 'borderedTinted', 'borderedProminent'] },
    buttonSize: { control: 'inline-radio', options: ['mini', 'small', 'medium', 'large'] },
    image: { control: 'select', options: ['', 'plus', 'square.and.pencil', 'folder', 'arrow.clockwise', 'trash'] },
  },
};

export const Filled = {};

/** Every configuration style. Use one filled (or borderedProminent) button for a screen's main action and plainer ones beside it. */
export const Styles = {
  render: (args, context) => frame(html`
    ${['filled', 'tinted', 'gray', 'plain', 'borderedProminent', 'borderedTinted', 'bordered', 'borderless'].map((style) => html`
      <div style="display:flex;align-items:center;gap:12px"><nc-button configuration=${style} title="Connect"></nc-button>${caption(style)}</div>`)}`, context),
};

/** The four sizes: mini and small titles are 15 pt, medium and large 17 pt; the insets and corners grow with the size. */
export const Sizes = {
  render: (args, context) => frame(html`
    ${['mini', 'small', 'medium', 'large'].map((size) => html`
      <div style="display:flex;align-items:center;gap:12px"><nc-button configuration="filled" button-size=${size} title="Deploy"></nc-button>${caption(size)}</div>`)}`, context),
};

/** A symbol beside the title, leading by default. */
export const WithSymbol = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" image="plus" title="New Server"></nc-button>
    <nc-button configuration="tinted" image="arrow.clockwise" title="Refresh"></nc-button>
    <nc-button configuration="gray" image="square.and.arrow.up" image-placement="trailing" title="Share"></nc-button>`), context),
};

/** An image-only button: give it an `aria-label`, since it has no title to read. */
export const SymbolOnly = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" image="plus" corner-style="capsule" aria-label="Add"></nc-button>
    <nc-button configuration="tinted" image="square.and.pencil" aria-label="Compose"></nc-button>
    <nc-button configuration="gray" image="ellipsis" corner-style="capsule" aria-label="More"></nc-button>
    <nc-button configuration="plain" image="trash" aria-label="Delete"></nc-button>`), context),
};

/** The image above the title, as in a grid of actions. */
export const ImageOnTop = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="gray" image="folder" image-placement="top" title="Files"></nc-button>
    <nc-button configuration="gray" image="server.rack" image-placement="top" title="Servers"></nc-button>
    <nc-button configuration="gray" image="key" image-placement="top" title="Keys"></nc-button>`), context),
};

export const WithSubtitle = {
  render: (args, context) => frame(html`<nc-button configuration="filled" button-size="large" image="arrow.down.to.line" title="Download Backup" subtitle="Notes · 24 MB"></nc-button>`, context),
};

export const Capsule = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" corner-style="capsule" title="Follow"></nc-button>
    <nc-button configuration="tinted" corner-style="capsule" button-size="small" title="Filter"></nc-button>`), context),
};

/** `button-role="destructive"` turns the style red; `primary` makes the title bold. */
export const Roles = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" button-role="primary" title="Save"></nc-button>
    <nc-button configuration="tinted" button-role="destructive" image="trash" title="Delete Server"></nc-button>
    <nc-button configuration="filled" button-role="destructive" title="Remove"></nc-button>`), context),
};

/** A full-width button: stretch it in its container. */
export const FullWidth = {
  render: (args, context) => frame(html`
    <nc-button configuration="filled" button-size="large" title="Continue" style="width:100%"></nc-button>
    <nc-button configuration="plain" title="Not Now" style="width:100%"></nc-button>`, context, { align: 'stretch' }),
};

export const Disabled = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" title="Deploy" disabled></nc-button>
    <nc-button configuration="tinted" title="Deploy" disabled></nc-button>
    <nc-button configuration="plain" title="Deploy" disabled></nc-button>`), context),
};

/** While the action runs, the spinner takes the image's place. */
export const Loading = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="filled" shows-activity-indicator title="Connecting…"></nc-button>
    <nc-button configuration="gray" shows-activity-indicator title="Syncing"></nc-button>`), context),
};

/** A pull-down button: set `menu` to a `NCMenu` and `shows-menu-as-primary-action`; `indicator="popup"` adds the chevrons. */
export const WithMenu = {
  render: (args, context) => {
    const menu = new NCMenu({ children: [
      new NCMenuAction({ title: 'Name', image: 'character', handler: () => {} }),
      new NCMenuAction({ title: 'Date Modified', image: 'clock', handler: () => {} }),
      new NCMenuAction({ title: 'Size', image: 'chart.bar', handler: () => {} }),
    ] });
    return frame(html`<nc-button configuration="gray" title="Sort By" indicator="popup" .menu=${menu} shows-menu-as-primary-action></nc-button>`, context);
  },
};

/** A toggle: each tap flips `selected`; a selected configuration button fills with the tint. */
export const Toggle = {
  render: (args, context) => frame(row(html`
    <nc-button configuration="gray" image="star" title="Favourite" changes-selection-as-primary-action></nc-button>
    <nc-button configuration="gray" image="star.fill" title="Favourite" changes-selection-as-primary-action selected></nc-button>`), context),
};

/** Without a configuration: the legacy system button (a tinted 15 pt title) and the close, info and add buttons. */
export const Legacy = {
  render: (args, context) => frame(row(html`
    <nc-button title="Show All"></nc-button>
    <nc-button button-role="destructive" title="Sign Out"></nc-button>
    <nc-button button-type="close" aria-label="Close"></nc-button>
    <nc-button button-type="infoLight" aria-label="Info"></nc-button>
    <nc-button button-type="contactAdd" aria-label="Add"></nc-button>`), context),
};
