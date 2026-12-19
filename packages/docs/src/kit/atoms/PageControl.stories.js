import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), align: 'center', ...options });
/** A page control sits over the pages it counts, usually imagery: here a dark backdrop stands in for one. */
const over = (content) => html`<div style="display:flex;justify-content:center;align-items:flex-end;width:100%;height:160px;border-radius:12px;padding-bottom:8px;box-sizing:border-box;
  background:linear-gradient(160deg, #1c3d6e, #0b1424)">${content}</div>`;

/**
 * `<ui-page-control>`: UIPageControl, the row of dots under paged content (onboarding pages, a gallery) showing which
 * page is on screen. Its dots are white by default, for use over imagery; give it other colours over a plain ground.
 * The app pages the content and sets `current-page` as it scrolls.
 *
 * | Attribute | |
 * | --- | --- |
 * | `number-of-pages` | how many dots |
 * | `current-page` | the page shown, from 0 |
 * | `hides-for-single-page` | hidden when there is only one page |
 * | `background-style` | `automatic` (default), `prominent` (on a capsule), `minimal` |
 * | `page-indicator-tint-color`, `current-page-indicator-tint-color` | the dots' colours (white 45% and white by default) |
 * | `direction` | `natural` (default), `leftToRight`, `rightToLeft`, `topToBottom`, `bottomToTop` |
 * | `disabled` | doesn't respond to taps |
 *
 * Event: `valueChanged` ({ currentPage }) when a tap on either side moves a page; page the content to match.
 */
export default {
  title: 'UI Kit/Atoms/PageControl',
  tags: ['autodocs'],
  render: (args, context) => frame(over(html`<ui-page-control number-of-pages=${args.numberOfPages} current-page=${args.currentPage} background-style=${args.backgroundStyle}></ui-page-control>`), context, { align: 'stretch' }),
  args: { numberOfPages: 4, currentPage: 1, backgroundStyle: 'automatic' },
  argTypes: { backgroundStyle: { control: 'inline-radio', options: ['automatic', 'prominent', 'minimal'] } },
};

export const OverImagery = {};

/** On a capsule, so the dots read over busy content. */
export const Prominent = { args: { backgroundStyle: 'prominent' } };

/** On the screen's own ground: give the dots label colours so they show in light and dark. */
export const OnPlainGround = {
  render: (args, context) => frame(html`<ui-page-control number-of-pages="3" current-page="0"
    page-indicator-tint-color="tertiaryLabel" current-page-indicator-tint-color="label"></ui-page-control>`, context),
};

export const Vertical = {
  render: (args, context) => frame(over(html`<ui-page-control number-of-pages="3" current-page="2" direction="topToBottom" style="align-self:center"></ui-page-control>`), context, { align: 'stretch' }),
};
