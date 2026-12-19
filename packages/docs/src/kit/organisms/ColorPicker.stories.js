import { html } from 'lit';
import { UIColorPickerViewController } from '@neocloud/uikit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-color-picker>`: the view of UIColorPickerViewController, the system colour picker: a grid of swatches (or a
 * spectrum, or red, green and blue sliders), an opacity slider and recent colours. Use it where the person picks a
 * colour of their own (a folder's or a label's colour). For a handful of named colours, a row of swatches or a menu is
 * simpler.
 *
 * Don't create the element yourself: make a `UIColorPickerViewController` (from `@neocloud/uikit`), set it up, and
 * present its `view` in a `<ui-sheet>`, as UIKit presents the picker.
 *
 * ```js
 * const picker = new UIColorPickerViewController();
 * picker.selectedColor = '#ff9500';
 * picker.supportsAlpha = false;
 * picker.delegate = { colorPickerViewControllerDidSelectColor: (picker, color, continuously) => setFolderColor(color) };
 * sheet.append(picker.view);
 * sheet.present();
 * ```
 *
 * | UIColorPickerViewController | |
 * | --- | --- |
 * | `selectedColor` | the colour, as a CSS colour (set a hex or rgb() string; read back rgb() or rgba()) |
 * | `supportsAlpha` | shows the opacity slider (true by default) |
 * | `title` | the heading ("Colors", or "Colours" in British English) |
 * | `delegate` | `colorPickerViewControllerDidSelectColor(picker, color, continuously)` as the colour changes (`continuously` while a slider is dragged); `colorPickerViewControllerDidFinish(picker)` when `finish()` is called |
 * | `view` | the `<ui-color-picker>` to present |
 *
 * The view's `page` property is the segment shown: `grid` (the default), `spectrum` or `sliders`.
 */
export default {
  title: 'UI Kit/Organisms/ColorPicker',
  tags: ['autodocs'],
};

// A screen's parameters go on each story: the docs page's description replaces the meta's own parameters.
const onScreen = { parameters: screenStory, globals: screenGlobals };

/** The screen the picker is presented over: a folder being edited. */
const editFolder = html`<nc-stack>
  <nc-screen title="Edit Folder">
    <nc-bar-item system-item="done"></nc-bar-item>
    <nc-list>
      <nc-section>
        <nc-row text="Name" value="Runbooks"></nc-row>
        <nc-row text="Colour" value="Orange" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>`;

const presentPicker = (context, configure) => {
  const picker = new UIColorPickerViewController();
  picker.selectedColor = '#ff9500';
  configure?.(picker);
  return screen(html`${editFolder}<ui-sheet detents="large" presented>${picker.view}</ui-sheet>`, { appearance: appearanceOf(context) });
};

/** The grid, with the folder's orange chosen. */
export const Grid = { ...onScreen, render: (args, context) => presentPicker(context) };

/** The sliders page, for an exact colour. */
export const Sliders = { ...onScreen, render: (args, context) => presentPicker(context, (picker) => { picker.view.page = 'sliders'; }) };

/** Without the opacity slider, for a colour that must be solid. */
export const WithoutOpacity = { ...onScreen, render: (args, context) => presentPicker(context, (picker) => { picker.supportsAlpha = false; }) };
