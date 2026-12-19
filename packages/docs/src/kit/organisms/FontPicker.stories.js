import { html } from 'lit';
import { NCFontPickerViewController } from '@neocloud/kit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-font-picker>`: the view of NCFontPickerViewController, the system font picker: a search field and the font
 * families in alphabetical sections, each name drawn in its own font, the chosen one ticked. Use it where the person
 * picks a typeface for their own content (a note's or a page's font).
 *
 * Don't create the element yourself: make a `NCFontPickerViewController` (from `@neocloud/kit`) and present its
 * `view` in a `<nc-sheet>`, as UIKit presents the picker. The web can't list the fonts a device has, so the picker
 * offers iOS's own families unless the app gives it `families`.
 *
 * ```js
 * const picker = new NCFontPickerViewController({ filteredTraits: ['traitMonoSpace'] });
 * picker.delegate = { fontPickerViewControllerDidPickFont: (picker, font) => { setFont(font.family); sheet.dismiss(); } };
 * sheet.append(picker.view);
 * sheet.present();
 * ```
 *
 * | NCFontPickerViewController | |
 * | --- | --- |
 * | `new NCFontPickerViewController(configuration)` | `includeFaces`, `displayUsingSystemFont` (names in the system font), `filteredTraits` (`['traitMonoSpace']` lists monospaced families only), `filteredLanguages` |
 * | `families` | the family names offered |
 * | `selectedFontDescriptor` | the chosen { family, face }, ticked in the list |
 * | `delegate` | `fontPickerViewControllerDidPickFont(picker, { family, face })` when the person taps a family; `fontPickerViewControllerDidCancel(picker)` when `cancel()` is called |
 * | `view` | the `<nc-font-picker>` to present |
 */
export default {
  title: 'NC Kit/Organisms/FontPicker',
  tags: ['autodocs'],
};

// A screen's parameters go on each story: the docs page's description replaces the meta's own parameters.
const onScreen = { parameters: screenStory, globals: screenGlobals };

/** The screen the picker is presented over: a note. */
const note = html`<nc-stack>
  <nc-screen title="Runbook" ground="plain">
    <nc-bar-item title="Aa"></nc-bar-item>
    <nc-content>
      <h1>Restarting web-01</h1>
      <p>Drain the server from the load balancer, wait for open requests to finish, then restart the container.</p>
    </nc-content>
  </nc-screen>
</nc-stack>`;

const presentPicker = (context, picker) =>
  screen(html`${note}<nc-sheet detents="large" presented>${picker.view}</nc-sheet>`, { appearance: appearanceOf(context) });

/** Every family, Avenir Next chosen, each name in its own font. */
export const Default = {
  ...onScreen,
  render: (args, context) => {
    const picker = new NCFontPickerViewController();
    picker.selectedFontDescriptor = { family: 'Avenir Next' };
    return presentPicker(context, picker);
  },
};

/** Only monospaced families, for code. */
export const Monospaced = {
  ...onScreen,
  render: (args, context) => presentPicker(context, new NCFontPickerViewController({ filteredTraits: ['traitMonoSpace'] })),
};

/** The names drawn in the system font, for a long list that reads evenly. */
export const InTheSystemFont = {
  ...onScreen,
  render: (args, context) => presentPicker(context, new NCFontPickerViewController({ displayUsingSystemFont: true })),
};
