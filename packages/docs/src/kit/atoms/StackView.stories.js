import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });
/** Outlines the stack, so its layout shows in the examples. */
const outline = 'outline:1px dashed var(--nc-color-separator);outline-offset:4px';

/**
 * `<nc-stack-view>`: NCStackView, a row or column of views (its children) with even spacing and alignment. Use it to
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
  title: 'NC Kit/Atoms/StackView',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<nc-stack-view axis=${args.axis} spacing=${args.spacing} alignment=${args.alignment} style=${outline}>
    <nc-image-view image="server.rack" point-size="28"></nc-image-view>
    <nc-label text="db-primary" style="flex-grow:1"></nc-label>
    <nc-label text-color="secondaryLabel" text="Running"></nc-label></nc-stack-view>`, context),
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
  render: (args, context) => frame(html`<nc-stack-view spacing="12" alignment="center">
    <nc-image-view image="person.crop.circle.fill" point-size="40" tint-color="systemGray"></nc-image-view>
    <nc-stack-view axis="vertical" spacing="2">
      <nc-label font="headline" text="Research Assistant"></nc-label>
      <nc-label font="subheadline" text-color="secondaryLabel" text="Summarises papers and notes"></nc-label>
    </nc-stack-view></nc-stack-view>`, context),
};

/** Buttons sharing the width equally. */
export const FillEqually = {
  render: (args, context) => frame(html`<nc-stack-view distribution="fillEqually" spacing="12">
    <nc-button configuration="gray" title="Cancel"></nc-button>
    <nc-button configuration="filled" title="Deploy"></nc-button></nc-stack-view>`, context),
};

/** Views spread to the ends with equal gaps between them. */
export const EqualSpacing = {
  render: (args, context) => frame(html`<nc-stack-view distribution="equalSpacing" alignment="center" style=${outline}>
    <nc-button configuration="plain" image="square.and.arrow.up" aria-label="Share"></nc-button>
    <nc-button configuration="plain" image="star" aria-label="Favourite"></nc-button>
    <nc-button configuration="plain" image="trash" aria-label="Delete"></nc-button>
    <nc-button configuration="plain" image="square.and.pencil" aria-label="Compose"></nc-button></nc-stack-view>`, context),
};

/** Inset by the layout margins. */
export const WithMargins = {
  render: (args, context) => frame(html`<nc-stack-view axis="vertical" spacing="4" layout-margins-relative-arrangement
    background-color="secondarySystemGroupedBackground" corner-radius="10">
    <nc-label font="headline" text="Nightly backup"></nc-label>
    <nc-label font="footnote" text-color="secondaryLabel" text="Finished at 02:14 · 1.2 GB"></nc-label></nc-stack-view>`, context),
};
