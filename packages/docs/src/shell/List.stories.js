import { html } from 'lit';
import { panel, screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * `<nc-list>` of `<nc-section>`s of rows (`nc-row`, `nc-message-row`). It flows with its screen, which scrolls.
 *
 * | `nc-list` attribute | |
 * | --- | --- |
 * | `appearance` | `insetGrouped` (rounded groups on the grey ground, the default), `grouped`, `plain` (edge to edge on white), `sidebar` |
 * | `editing` | edit mode: rows show their editing accessories (⊖, ⊕, the selection circle of `accessories="multiselect"`) |
 *
 * | `nc-section` attribute | |
 * | --- | --- |
 * | `header` | a short title over the group, shown in capitals (iCloud, Pinned) |
 * | `footer` | a sentence under the group saying what its settings do |
 *
 * A section's last row draws no separator, whatever rows your framework adds or takes away.
 *
 * **Swipe actions**: give a row `<nc-action swipe="trailing">` (or `"leading"`) children, each with `title`, `symbol`,
 * `destructive` or `color`; each fires `select` on itself when chosen (it doesn't bubble, so the row isn't opened too:
 * listen on the action). Trailing actions read outermost first, and a full swipe
 * performs the first, as iOS 18 does (Mail: Delete; Reminders: Delete, Flag, Details). Works on `nc-row` and
 * `nc-message-row`.
 *
 * **Section index**: wrap a lettered list in `<nc-section-index>` for Contacts' A–Z down the trailing edge; tapping or
 * dragging along it jumps to the `nc-section` headed by that letter (or the next one after it). `letters` sets the
 * letters (default A–Z and #), `hide-index` hides them (while searching), and it fires a cancelable `jump` ({ letter }).
 */
export default {
  title: 'Shell/List',
  tags: ['autodocs'],
  render: (args, context) => panel(html`<nc-list appearance=${args.appearance} style="width:100%">
    <nc-section header="iCloud" footer="Folders on iCloud are on every device signed in to it.">
      <nc-row text="All iCloud" symbol="folder" value="8" accessory="chevron"></nc-row>
      <nc-row text="Notes" symbol="folder" value="3" accessory="chevron"></nc-row>
      <nc-row text="Work" symbol="folder" value="3" accessory="chevron"></nc-row>
    </nc-section>
    <nc-section header="On My iPhone">
      <nc-row text="Ideas" symbol="folder" value="1" accessory="chevron"></nc-row>
    </nc-section>
  </nc-list>`, { appearance: appearanceOf(context), padding: 0, ground: args.appearance === 'plain' ? 'plain' : 'grouped', align: 'stretch' }),
  argTypes: { appearance: { control: 'inline-radio', options: ['insetGrouped', 'grouped', 'plain', 'sidebar'] } },
};

export const InsetGrouped = { args: { appearance: 'insetGrouped' } };
export const Grouped = { args: { appearance: 'grouped' } };
export const Plain = { args: { appearance: 'plain' } };
export const Sidebar = { args: { appearance: 'sidebar' } };

/** Swipe a row left for its trailing actions (Delete, More) or right for its leading one (Pin), as Mail's messages. */
export const SwipeActions = {
  render: (args, context) => panel(html`<nc-list appearance="plain" style="width:100%">
    <nc-section>
      ${['Release notes', 'Weekly sync', 'Invoice 2041'].map((subject) => html`<nc-row text=${subject} subtitle="Swipe left or right" accessory="chevron">
        <nc-action swipe="trailing" title="Delete" symbol="trash" destructive></nc-action>
        <nc-action swipe="trailing" title="More" symbol="ellipsis" color="systemGray"></nc-action>
        <nc-action swipe="leading" title="Pin" symbol="pin.fill" color="systemYellow"></nc-action>
      </nc-row>`)}
    </nc-section>
  </nc-list>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain', align: 'stretch' }),
};

const PEOPLE = ['Kate Bell', 'Anna Haro', 'Daniel Higgins', 'David Taylor', 'Hank Zakroff', 'John Appleseed', 'Maria Lopez', 'Omar Said',
  'Priya Patel', 'Quinn Baker', 'Ravi Shah', 'Sara Young', 'Tom Wright', 'Uma Bose', 'Victor Hugo', 'Wendy Cho', 'Xia Lin', 'Yusuf Ali', 'Zoe Park'];
const surname = (name) => name.split(' ').at(-1);
const byLetter = Object.entries(Object.groupBy([...PEOPLE].sort((a, b) => surname(a).localeCompare(surname(b))), (name) => surname(name)[0])).sort();

/** Contacts' people list: plain, on white, a section per letter, and the A–Z index down the trailing edge. */
export const SectionIndex = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`<nc-stack><nc-screen title="Contacts" ground="plain">
    <nc-section-index>
      <nc-list appearance="plain">
        ${byLetter.map(([letter, names]) => html`<nc-section header=${letter}>${names.map((name) => html`<nc-row text=${name}></nc-row>`)}</nc-section>`)}
      </nc-list>
    </nc-section-index>
  </nc-screen></nc-stack>`, { appearance: appearanceOf(context) }),
};
