import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-switch>`: NCSwitch, an on/off control for a setting that takes effect at once. In a list, put it in a row
 * (`<nc-row accessory="switch">`, which fires `change` { on }) rather than placing a raw switch beside a label yourself.
 *
 * | Attribute | |
 * | --- | --- |
 * | `on` | whether it is on |
 * | `disabled` | dimmed, doesn't respond (also `is-enabled="false"`) |
 * | `on-tint-color` | the track's colour when on (systemGreen by default): a colour name such as `systemBlue`, or any CSS colour |
 * | `thumb-tint-color` | the thumb's colour (white by default) |
 *
 * Events: `valueChanged` ({ isOn }) when the person flips or drags it, then `primaryActionTriggered`. Setting `on`
 * from code fires nothing, as `setOn(_:animated:)` doesn't in UIKit.
 */
export default {
  title: 'NC Kit/Atoms/Switch',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-switch ?on=${args.on} ?disabled=${args.disabled} on-tint-color=${args.onTintColor || ''} aria-label="Sync notes"></nc-switch>`, { appearance: appearanceOf(context) }),
  args: { on: true, disabled: false, onTintColor: '' },
  argTypes: { onTintColor: { control: 'select', options: ['', 'systemBlue', 'systemOrange', 'systemPink', 'systemIndigo'] } },
};

export const On = {};
export const Off = { args: { on: false } };
export const Disabled = { args: { disabled: true } };
export const DisabledOff = { args: { on: false, disabled: true } };
/** A different on colour, for an app whose switches follow its tint. Keep the default green unless the design asks. */
export const Tinted = { args: { onTintColor: 'systemBlue' } };
