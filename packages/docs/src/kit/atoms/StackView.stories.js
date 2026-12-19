import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });
/** Outlines the stack, so its layout shows in the examples. */
const outline = 'outline:1px dashed var(--ui-color-separator);outline-offset:4px';

/**
 * `<ui-stack-view>`: UIStackView, a row or column of views (its children) with even spacing and alignment. Use it to
 * lay out a custom view: an icon beside two lines of text, a row of buttons. For lists use `<nc-list>` and rows; for a
 * page of text, `<nc-content>`. Hidden children (`hidden`) drop out of the layout.
 *
 * | Attribute | |
 * | --- | --- |
 * | `axis` | `horizontal` (default) or `vertical` |
 * | `spacing` | points between the views |
 * | `alignment` | across the axis: `fill` (default), `leading`/`top`, `center`, `trailing`/`bottom`, `firstBaseline`, `lastBaseline` |
 * | `distribution` | along the axis: `fill` (default: the view with no size of its own, or else the lowest content-hugging priority, takes the space left; an image view hugs less than a label, as in UIKit), `fillEqually`, `fillProportionally`, `equalSpacing`, `equalCentering` |
 * | `layout-margins-relative-arrangement` | inset the views by `directionalLayoutMargins` (8 pt each side by default; a property `{ top, leading, bottom, trailing }`) |
 *
 * Methods: `addArrangedSubview(view)`, `insertArrangedSubview(view, index)`, `removeArrangedSubview(view)`,
 * `setCustomSpacing(points, { after: view })`. To choose which view takes the spare space, give it `style="flex-grow:1"`
(as the name below has). No events.
 */
export default {
  title: 'UI Kit/Atoms/StackView',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-stack-view axis=${args.axis} spacing=${args.spacing} alignment=${args.alignment} style=${outline}>
    <ui-image-view image="server.rack" point-size="28"></ui-image-view>
    <ui-label text="db-primary" style="flex-grow:1"></ui-label>
    <ui-label text-color="secondaryLabel" text="Running"></ui-label></ui-stack-view>`, context),
  args: { axis: 'horizontal', spacing: 12, alignment: 'center' },
  argTypes: {
    axis: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    alignment: { control: 'select', options: ['fill', 'leading', 'center', 'trailing', 'firstBaseline', 'lastBaseline'] },
  },
};

export const Horizontal = {};
export const Vertical = { args: { axis: 'vertical', spacing: 4, alignment: 'leading' } };

/** A symbol beside a title and subtitle: a horizontal stack holding a vertical one. */
export const Nested = {
  render: (args, context) => frame(html`<ui-stack-view spacing="12" alignment="center">
    <ui-image-view image="person.crop.circle.fill" point-size="40" tint-color="systemGray"></ui-image-view>
    <ui-stack-view axis="vertical" spacing="2">
      <ui-label font="headline" text="Research Assistant"></ui-label>
      <ui-label font="subheadline" text-color="secondaryLabel" text="Summarises papers and notes"></ui-label>
    </ui-stack-view></ui-stack-view>`, context),
};

/** Buttons sharing the width equally. */
export const FillEqually = {
  render: (args, context) => frame(html`<ui-stack-view distribution="fillEqually" spacing="12">
    <ui-button configuration="gray" title="Cancel"></ui-button>
    <ui-button configuration="filled" title="Deploy"></ui-button></ui-stack-view>`, context),
};

/** Views spread to the ends with equal gaps between them. */
export const EqualSpacing = {
  render: (args, context) => frame(html`<ui-stack-view distribution="equalSpacing" alignment="center" style=${outline}>
    <ui-button configuration="plain" image="square.and.arrow.up" aria-label="Share"></ui-button>
    <ui-button configuration="plain" image="star" aria-label="Favourite"></ui-button>
    <ui-button configuration="plain" image="trash" aria-label="Delete"></ui-button>
    <ui-button configuration="plain" image="square.and.pencil" aria-label="Compose"></ui-button></ui-stack-view>`, context),
};

/** Inset by the layout margins. */
export const WithMargins = {
  render: (args, context) => frame(html`<ui-stack-view axis="vertical" spacing="4" layout-margins-relative-arrangement
    background-color="secondarySystemGroupedBackground" corner-radius="10">
    <ui-label font="headline" text="Nightly backup"></ui-label>
    <ui-label font="footnote" text-color="secondaryLabel" text="Finished at 02:14 · 1.2 GB"></ui-label></ui-stack-view>`, context),
};
