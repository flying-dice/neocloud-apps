import { html } from 'lit';
import { panel, appearanceOf } from '../frames.js';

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
 * Swipe actions need the kit's `nc-collection-view` for now (Patterns/Swipe actions and context menus): rows in an
 * `nc-list` find no list to ask for them. Context menus work on its rows.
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
