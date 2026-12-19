import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });

/**
 * `<ui-progress-view>`: UIProgressView, a bar that fills as a task of known length goes on (an upload, a backup, a
 * download). For work of unknown length use `<ui-activity-indicator-view>`. It has no width of its own: it fills its
 * container.
 *
 * | Attribute | |
 * | --- | --- |
 * | `progress` | how far along, 0 to 1 (or call `setProgress(value, animated)`) |
 * | `progress-view-style` | `default` (a rounded bar on a grey track), or `bar` (flat, no track: under a navigation bar) |
 * | `progress-tint-color` | the fill (the tint by default): a colour name such as `systemGreen`, or CSS |
 * | `track-tint-color` | the track (systemFill by default) |
 *
 * No events.
 */
export default {
  title: 'UI Kit/Atoms/ProgressView',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-progress-view progress=${args.progress} progress-view-style=${args.style}
    progress-tint-color=${args.progressTintColor || ''} aria-label="Upload"></ui-progress-view>`, context),
  args: { progress: 0.4, style: 'default', progressTintColor: '' },
  argTypes: {
    progress: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    style: { control: 'inline-radio', options: ['default', 'bar'] },
    progressTintColor: { control: 'select', options: ['', 'systemGreen', 'systemOrange', 'systemRed'] },
  },
};

export const Default = {};
export const Bar = { args: { style: 'bar', progress: 0.65 } };
export const Complete = { args: { progress: 1, progressTintColor: 'systemGreen' } };

/** With a caption above, as in a row for a download. */
export const WithCaption = {
  render: (args, context) => frame(html`<div style="display:grid;gap:8px">
    <div style="display:flex;justify-content:space-between"><ui-label font="subheadline" text="Uploading backup"></ui-label>
      <ui-label font="subheadline" text-color="secondaryLabel" text="18 of 24 MB"></ui-label></div>
    <ui-progress-view progress="0.75" aria-label="Uploading backup"></ui-progress-view></div>`, context),
};
