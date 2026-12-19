import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });

/**
 * `<ui-slider>`: UISlider, for choosing a value from a continuous range where the exact number matters less than the
 * feel (brightness, a volume, a cache size). For a precise count use `<ui-stepper>`; for a few named levels, a
 * `<ui-segmented-control>`. It fills its container's width.
 *
 * | Attribute | |
 * | --- | --- |
 * | `value` | the value (0 by default) |
 * | `minimum-value`, `maximum-value` | the range (0 to 1 by default) |
 * | `is-continuous` | send `valueChanged` while dragging (default), or `is-continuous="false"` only on release |
 * | `minimum-value-image`, `maximum-value-image` | SF Symbols at each end, such as `sun.min` and `sun.max` |
 * | `minimum-track-tint-color` | the filled track (the tint by default) |
 * | `maximum-track-tint-color` | the rest of the track (systemFill) |
 * | `thumb-tint-color` | the thumb (white) |
 * | `disabled` | dimmed, doesn't respond |
 *
 * Event: `valueChanged` ({ value }) as the person drags it (or with the arrow keys).
 */
export default {
  title: 'UI Kit/Atoms/Slider',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-slider value=${args.value} minimum-value=${args.min} maximum-value=${args.max} ?disabled=${args.disabled} aria-label="Cache size"></ui-slider>`, context),
  args: { value: 0.5, min: 0, max: 1, disabled: false },
};

export const Default = {};

/** Symbols at the ends say which way is more. */
export const WithImages = {
  render: (args, context) => frame(html`<ui-slider value="0.7" minimum-value-image="sun.min" maximum-value-image="sun.max" aria-label="Brightness"></ui-slider>`, context),
};

/** A range in your own units, with its value shown beside it. */
export const WithValue = {
  render: (args, context) => frame(html`<div style="display:grid;gap:4px">
    <div style="display:flex;justify-content:space-between"><ui-label text="Keep backups"></ui-label><ui-label id="days" text-color="secondaryLabel" text="30 days"></ui-label></div>
    <ui-slider value="30" minimum-value="1" maximum-value="90" aria-label="Keep backups"
      @valueChanged=${(e) => { e.target.parentElement.querySelector('#days').text = `${Math.round(e.detail.value)} days`; }}></ui-slider></div>`, context),
};

export const Tinted = {
  render: (args, context) => frame(html`<ui-slider value="0.35" minimum-track-tint-color="systemOrange" aria-label="CPU limit"></ui-slider>`, context),
};

export const Disabled = { args: { disabled: true } };
