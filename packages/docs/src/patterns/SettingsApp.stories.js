import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { NCCellAccessory, menu, action } from '@neocloud/kit';
import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * A settings app, as iOS 18's Settings is built and as NeoCloud builds it: grouped forms that drill down, with a
 * search over all of them. Every app's own settings screen uses the same rows.
 *
 * | What | iOS 18 Settings | NeoCloud | SwiftUI |
 * | --- | --- | --- | --- |
 * | A page that opens another | a row with its white-on-colour icon, name, current value and chevron | `nc-row symbol tile value accessory="chevron"` | `NavigationLink { … } label: { LabeledContent { Text(value) } label: { Label(…) } }` |
 * | A switch | the row's switch, acting at once | `nc-row accessory="switch" on` (fires `change` { on }) | `Toggle` |
 * | One of a few choices | its own page, the chosen one with a checkmark, a footer explaining them | `nc-row accessory="checkmark"` on the chosen one | `Picker` with `.pickerStyle(.navigationLink)` or `.inline` |
 * | A short choice in place | the value with ⌃⌄; a tap opens a menu (Reminders' Priority) | `NCCellAccessory.popUpMenu(menu)` on the row (below) | `Picker` (the menu style, a `Form`'s default) |
 * | A read-only value | the value in grey, no chevron (About) | `nc-row value` | `LabeledContent` |
 * | Explaining a group | the footer under it | `nc-section footer` | `Section { … } footer: { Text(…) }` |
 * | A control | a slider, stepper or segmented control in its row | `nc-slider`, `nc-stepper` (`slot="accessory"`), `nc-segmented-control` | `Slider`, `Stepper`, `Picker(.segmented)` |
 * | A destructive action | red, last, in its own group | `nc-row destructive` | `Button(role: .destructive)` |
 * | Search | under the title; results show where each setting is | `nc-search`, results as `nc-row`s whose `subtitle` is the path | `.searchable` |
 *
 * A pop-up choice is the kit's accessory, set once the row has drawn:
 *
 * ```js
 * row.updateComplete.then(() => {
 *   row.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'],
 *     children: ['Never', '30 Seconds', '1 Minute'].map((title) => action({ title, state: title === current ? 'on' : 'off', handler: () => choose(title) })) }))];
 * });
 * ```
 *
 * **Where NeoCloud differs on purpose**: the title is small in the bar, never large; the search field stays on the
 * ground under the bar while searching.
 *
 * **Not yet in the shell or kit**: the large account row at the top (a 60 pt picture, its name and a line under it;
 * here a normal row with a picture) and the card that opens a page (General's icon, name and description), which
 * the kit has only as Svelte patterns (`AccountRow`, `HeaderCard`).
 */
export default {
  title: 'Patterns/Settings app',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const root = html`
  <nc-screen title="Settings" data-screen="settings">
    <nc-search placeholder="Search"></nc-search>
    <nc-list>
      <nc-section>
        <nc-row text="Optimus Prime" subtitle="NeoCloud Account, Keychain, Backups" image=${monogram('Optimus Prime', 60)} accessory="chevron"></nc-row>
      </nc-section>
      <nc-section>
        <nc-row text="Airplane Mode" symbol="airplane" tile="systemOrange" accessory="switch"></nc-row>
        <nc-row text="Wi-Fi" symbol="wifi" tile="systemBlue" value="Office" accessory="chevron"></nc-row>
        <nc-row text="Bluetooth" symbol="bluetooth" tile="systemBlue" value="On" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section>
        <nc-row text="General" symbol="gearshape.fill" tile="systemGray" accessory="chevron"></nc-row>
        <nc-row text="Accessibility" symbol="accessibility" tile="systemBlue" accessory="chevron"></nc-row>
        <nc-row text="Display & Brightness" symbol="sun.max.fill" tile="systemBlue" accessory="chevron"></nc-row>
        <nc-row text="Notifications" symbol="bell.fill" tile="systemRed" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section>
        <nc-row text="Privacy & Security" symbol="hand.raised.fill" tile="systemBlue" accessory="chevron"></nc-row>
        <nc-row text="Keychain" symbol="key.fill" tile="systemGray" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>`;

/** The first page: the account, then groups of pages, each with its coloured icon; switches act in place. */
export const Root = {
  render: (args, context) => screen(html`<nc-stack>${root}</nc-stack>`, { appearance: appearanceOf(context) }),
};

const general = html`
  <nc-screen title="General" data-screen="general">
    <nc-list>
      <nc-section><nc-row text="About" accessory="chevron"></nc-row></nc-section>
      <nc-section>
        <nc-row text="Date & Time" accessory="chevron"></nc-row>
        <nc-row text="Keyboard" accessory="chevron"></nc-row>
        <nc-row text="Language & Region" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section><nc-row text="Transfer or Reset" accessory="chevron"></nc-row></nc-section>
    </nc-list>
  </nc-screen>`;

/** A page of switches: they act at once, under a header, with a footer saying what the group does. */
export const Switches = {
  render: (args, context) => screen(html`<nc-stack>
    ${general}
    <nc-screen title="Keyboards" data-screen="keyboards">
      <nc-list>
        <nc-section>
          <nc-row text="Keyboards" value="2" accessory="chevron"></nc-row>
          <nc-row text="One-Handed Keyboard" value="Off" accessory="chevron"></nc-row>
        </nc-section>
        <nc-section header="All Keyboards" footer="Double-tapping the space bar inserts a full stop followed by a space.">
          <nc-row text="Auto-Capitalisation" accessory="switch" on></nc-row>
          <nc-row text="Auto-Correction" accessory="switch" on></nc-row>
          <nc-row text="Check Spelling" accessory="switch" on></nc-row>
          <nc-row text="Caps Lock" accessory="switch"></nc-row>
          <nc-row text="“.” Shortcut" accessory="switch" on></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** One of a few choices, on its own page: a checkmark on the chosen one, a footer explaining them. */
export const Choice = {
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="Keyboards" data-screen="keyboards"></nc-screen>
    <nc-screen title="One-Handed Keyboard" data-screen="choice">
      <nc-list>
        <nc-section footer="Press and hold the globe key to move the keyboard to one side.">
          <nc-row text="Off" accessory="checkmark"></nc-row>
          <nc-row text="Left"></nc-row>
          <nc-row text="Right"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** Read-only values (About): the value in grey and no chevron; a row that opens something keeps its chevron. */
export const Values = {
  render: (args, context) => screen(html`<nc-stack>
    ${general}
    <nc-screen title="About" data-screen="about">
      <nc-list>
        <nc-section>
          <nc-row text="Name" value="vos-dev" accessory="chevron"></nc-row>
          <nc-row text="NeoCloud Version" value="2.4.0" accessory="chevron"></nc-row>
          <nc-row text="Region" value="eu-west"></nc-row>
          <nc-row text="Serial Number" value="NC-7F3K-29QD"></nc-row>
        </nc-section>
        <nc-section>
          <nc-row text="Apps" value="18"></nc-row>
          <nc-row text="Capacity" value="512 GB"></nc-row>
          <nc-row text="Available" value="211.4 GB"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** A pop-up choice: the value with ⌃⌄, a menu of the choices on a tap. */
const popUp = (choices, current) => ref((row) => {
  if (!row || row.dataset.popUp) return;
  row.dataset.popUp = 'yes';
  row.updateComplete.then(() => {
    row.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'],
      children: choices.map((title) => action({ title, state: title === current ? 'on' : 'off' })) }))];
  });
});

/** Controls in rows: a segmented choice, a slider, a stepper, a pop-up choice, then a switch and a drill-down. */
export const Controls = {
  render: (args, context) => screen(html`<nc-stack>
    ${root}
    <nc-screen title="Display & Brightness" data-screen="display">
      <nc-list>
        <nc-section header="Appearance">
          <nc-row><nc-segmented-control items="Light,Dark,Automatic" selected-segment-index="2" style="width:100%"></nc-segmented-control></nc-row>
        </nc-section>
        <nc-section header="Brightness">
          <nc-row><nc-slider value="0.6" minimum-value-image="sun.min" maximum-value-image="sun.max" style="width:100%"></nc-slider></nc-row>
        </nc-section>
        <nc-section footer="Zoom makes everything on the screen larger. The screen locks after the Auto-Lock time without a touch.">
          <nc-row text="Zoom Level"><nc-stepper slot="accessory" value="2" minimum-value="1" maximum-value="4"></nc-stepper></nc-row>
          <nc-row text="Auto-Lock" value="1 Minute" ${popUp(['30 Seconds', '1 Minute', '5 Minutes', 'Never'], '1 Minute')}></nc-row>
        </nc-section>
        <nc-section>
          <nc-row text="Bold Text" accessory="switch"></nc-row>
          <nc-row text="Text Size" accessory="chevron"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** Searching: the matching settings, each with where it is as its second line; a tap goes there. */
export const Searching = {
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="Settings" data-screen="settings">
      <nc-search placeholder="Search" .text=${'keyb'}></nc-search>
      <nc-list>
        <nc-section>
          <nc-row text="Keyboard" subtitle="General" symbol="keyboard" tile="systemGray" accessory="chevron"></nc-row>
          <nc-row text="Keyboards" subtitle="General › Keyboard" symbol="keyboard" tile="systemGray" accessory="chevron"></nc-row>
          <nc-row text="One-Handed Keyboard" subtitle="General › Keyboard" symbol="keyboard" tile="systemGray" accessory="chevron"></nc-row>
          <nc-row text="Full Keyboard Access" subtitle="Accessibility › Keyboards" symbol="accessibility" tile="systemBlue" accessory="chevron"></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};
