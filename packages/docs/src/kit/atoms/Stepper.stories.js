import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context, options = {}) => panel(content, { appearance: appearanceOf(context), ...options });

/**
 * `<ui-stepper>`: UIStepper, minus and plus buttons that change a count by a fixed step (replicas, retries, copies).
 * It shows no number: put the value in a label beside it and update the label on `valueChanged`. For a value where
 * feel matters more than the number, use `<ui-slider>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `value` | the value (0 by default) |
 * | `minimum-value`, `maximum-value` | the range (0 to 100 by default); the button at an end is dimmed |
 * | `step-value` | how much each tap changes it (1) |
 * | `autorepeat` | holding a button keeps stepping, faster and faster (on by default; `autorepeat="false"` turns it off) |
 * | `wraps` | going past one end wraps to the other |
 * | `disabled` | dimmed, doesn't respond |
 *
 * Event: `valueChanged` ({ value }) on each step.
 */
export default {
  title: 'UI Kit/Atoms/Stepper',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-stepper value=${args.value} minimum-value=${args.min} maximum-value=${args.max} ?disabled=${args.disabled} aria-label="Replicas"></ui-stepper>`, context),
  args: { value: 3, min: 1, max: 10, disabled: false },
};

export const Default = {};

/** At its minimum the minus button is dimmed. */
export const AtMinimum = { args: { value: 1 } };

export const Disabled = { args: { disabled: true } };

/** With its value in a label, updated on `valueChanged`. */
export const WithValue = {
  render: (args, context) => frame(html`<div style="display:flex;align-items:center;justify-content:space-between;width:100%">
    <ui-label id="replicas" text="Replicas: 3"></ui-label>
    <ui-stepper value="3" minimum-value="1" maximum-value="10" aria-label="Replicas"
      @valueChanged=${(e) => { e.target.parentElement.querySelector('#replicas').text = `Replicas: ${e.detail.value}`; }}></ui-stepper></div>`, context, { align: 'stretch' }),
};
