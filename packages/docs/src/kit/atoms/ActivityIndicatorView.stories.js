import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-activity-indicator-view>`: NCActivityIndicatorView, the spinner that shows work of unknown length is under way
 * (loading a server's containers, connecting an assistant). When you know how far along the work is, use
 * `<nc-progress-view>` instead. In a button, set the button's `shows-activity-indicator` rather than adding a spinner.
 *
 * | Attribute | |
 * | --- | --- |
 * | `indicator-style` | `medium` (20 pt, the default) or `large` (37 pt) |
 * | `color` | the spokes' colour (secondaryLabel by default): a colour name such as `systemBlue`, or CSS |
 * | `animating` | spinning; on by default. Stop it from code with `stopAnimating()` (or `.isAnimating = false`), start it with `startAnimating()` |
 * | `hides-when-stopped` | on by default: a stopped indicator is hidden. `hides-when-stopped="false"` keeps it showing |
 *
 * No events.
 */
export default {
  title: 'NC Kit/Atoms/ActivityIndicatorView',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-activity-indicator-view indicator-style=${args.indicatorStyle} color=${args.color || ''}></nc-activity-indicator-view>`, { appearance: appearanceOf(context) }),
  args: { indicatorStyle: 'medium', color: '' },
  argTypes: {
    indicatorStyle: { control: 'inline-radio', options: ['medium', 'large'] },
    color: { control: 'select', options: ['', 'label', 'systemBlue', 'systemGray'] },
  },
};

export const Medium = {};
export const Large = { args: { indicatorStyle: 'large' } };
export const Coloured = { args: { color: 'systemBlue' } };

/** Beside a line of text, while a list loads. */
export const WithLabel = {
  render: (args, context) => panel(html`<div style="display:flex;align-items:center;gap:8px">
    <nc-activity-indicator-view></nc-activity-indicator-view>
    <nc-label font="subheadline" text-color="secondaryLabel" text="Loading containers…"></nc-label></div>`, { appearance: appearanceOf(context) }),
};

/** Stopped but kept on screen (`hides-when-stopped="false"`): the spokes hold still. */
export const Stopped = {
  render: (args, context) => panel(html`<nc-activity-indicator-view indicator-style="large" hides-when-stopped="false" .isAnimating=${false}></nc-activity-indicator-view>`, { appearance: appearanceOf(context) }),
};
