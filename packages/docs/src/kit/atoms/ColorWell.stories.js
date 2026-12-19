import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<nc-color-well>`: NCColorWell, a 28 pt swatch that opens the colour picker (here the browser's own). Use it where the
 * person chooses a colour (a folder's or a tag's), usually at the trailing end of a row beside its label.
 *
 * | Attribute | |
 * | --- | --- |
 * | `selected-color` | the colour shown: a colour name such as `systemBlue`, or any CSS colour. Without one the well shows the full colour wheel |
 * | `title` | the picker's title, and the well's accessible name |
 * | `supports-alpha` | whether the picker offers opacity (on by default; `supports-alpha="false"` turns it off) |
 * | `disabled` | doesn't respond (also `is-enabled="false"`); it is drawn unchanged |
 *
 * Event: `valueChanged` ({ color }, as `#rrggbb`) when the person picks a colour.
 */
export default {
  title: 'NC Kit/Atoms/ColorWell',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-color-well selected-color=${args.selectedColor || ''} title="Folder Colour" ?disabled=${args.disabled}></nc-color-well>`, { appearance: appearanceOf(context) }),
  args: { selectedColor: 'systemBlue', disabled: false },
  argTypes: { selectedColor: { control: 'select', options: ['', 'systemBlue', 'systemGreen', 'systemOrange', 'systemPurple', '#ff2d55'] } },
};

export const WithColour = {};

/** No colour chosen yet: the well shows the colour wheel. */
export const NoColour = { args: { selectedColor: '' } };

/** Beside its label, as a folder's colour in a settings screen. */
export const WithLabel = {
  render: (args, context) => panel(html`<div style="display:flex;align-items:center;justify-content:space-between;width:100%">
    <nc-label text="Folder Colour"></nc-label>
    <nc-color-well selected-color="systemOrange" title="Folder Colour"></nc-color-well></div>`, { appearance: appearanceOf(context), align: 'stretch' }),
};
