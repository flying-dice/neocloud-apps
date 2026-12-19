import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/** A material shows what is behind it, so the examples sit on colourful content. */
const backdrop = (content) => html`<div style="display:grid;gap:12px;padding:16px;border-radius:12px;
  background:radial-gradient(circle at 20% 25%, #ff9f0a 0 18%, transparent 19%), radial-gradient(circle at 80% 70%, #30d158 0 20%, transparent 21%),
  radial-gradient(circle at 60% 15%, #0a84ff 0 14%, transparent 15%), linear-gradient(135deg, #5e5ce6, #ff375f)">${content}</div>`;
const card = (effect) => html`<ui-visual-effect-view effect=${effect} corner-radius="12" style="padding:12px 16px">
  <ui-label font="headline" text=${effect}></ui-label></ui-visual-effect-view>`;
const frame = (content, context) => panel(backdrop(content), { appearance: appearanceOf(context), align: 'stretch' });

/**
 * `<ui-visual-effect-view>`: UIVisualEffectView with a UIBlurEffect: a translucent material that blurs what is behind
 * it, for a custom view floating over content (an overlay on a photo, a floating panel). The shell's bars, sheets and
 * menus already draw their own materials: don't put a material behind them.
 *
 * | Attribute | |
 * | --- | --- |
 * | `effect` | the material: `systemUltraThinMaterial`, `systemThinMaterial`, `systemMaterial` (default), `systemThickMaterial`, `systemChromeMaterial`; each also with `Light` or `Dark` to fix its appearance (`systemMaterialDark`). The older `extraLight`, `light`, `dark`, `regular`, `prominent` too |
 * | `vibrancy` | colours plain text inside it as UIVibrancyEffect does: `label`, `secondaryLabel`, `tertiaryLabel`, `quaternaryLabel`, `fill`, `secondaryFill`, `tertiaryFill`, `separator`. It doesn't reach `ui-*` views (a `<ui-label>` keeps its own `text-color`) |
 *
 * Put the content inside the element; it draws above the material. Round the corners with `corner-radius` (points, continuous
 * corners as UIKit draws them), not CSS `border-radius`, which the view clears.
 * No events.
 */
export default {
  title: 'UI Kit/Atoms/VisualEffectView',
  tags: ['autodocs'],
  render: (args, context) => frame(card(args.effect), context),
  args: { effect: 'systemMaterial' },
  argTypes: { effect: { control: 'select', options: ['systemUltraThinMaterial', 'systemThinMaterial', 'systemMaterial', 'systemThickMaterial', 'systemChromeMaterial'] } },
};

export const Default = {};

/** The materials, thinnest to thickest: thicker ones keep text readable over busier content. */
export const Materials = {
  render: (args, context) => frame(html`${['systemUltraThinMaterial', 'systemThinMaterial', 'systemMaterial', 'systemThickMaterial', 'systemChromeMaterial'].map((effect) => card(effect))}`, context),
};
