import { UITableView, UITableViewCell } from '@neocloud/uikit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-table-view>` and `<ui-table-view-cell>`: UITableView and UITableViewCell, a list driven by UIKit's data
 * source and delegate: the table asks for the number of sections and rows and for each row's cell, and tells the
 * delegate what the person selects. It draws the same rows, separators and groups as the kit's lists.
 *
 * **For a new app, use `<nc-list>`, `<nc-section>` and `<nc-row>`: the house way.** The app's framework renders the
 * rows from its state, as with any other markup, and the shell gives them the house look. Reach for the table view
 * only to port UIKit code that is written against UITableView's data source.
 *
 * ```js
 * const table = new UITableView({ style: 'insetGrouped' });
 * table.register(UITableViewCell, 'cell');
 * table.dataSource = {
 *   numberOfSections: () => 1,
 *   numberOfRowsInSection: () => servers.length,
 *   cellForRowAt: (table, indexPath) => {
 *     const cell = table.dequeueReusableCell('cell', indexPath);
 *     const content = cell.defaultContentConfiguration();
 *     content.text = servers[indexPath.row].name;
 *     cell.contentConfiguration = content;
 *     cell.accessoryType = 'disclosureIndicator';
 *     return cell;
 *   },
 * };
 * table.delegate = { didSelectRowAt: (table, indexPath) => open(servers[indexPath.row]) };
 * ```
 *
 * | `<ui-table-view>` | |
 * | --- | --- |
 * | `style-type` | `plain` (the default), `grouped` or `insetGrouped` (`new UITableView({ style })` sets it) |
 * | `separator-style` | `singleLine` (the default) or `none` |
 * | `editing` | edit mode |
 * | `allows-selection="false"` | rows can't be selected |
 * | `allows-multiple-selection` | several rows can be selected |
 * | `scrolls="false"` | doesn't scroll itself: it grows with its rows, inside a screen that scrolls |
 *
 * Its `dataSource` has `numberOfSections`, `numberOfRowsInSection`, `cellForRowAt`, `titleForHeaderInSection` and
 * `titleForFooterInSection`; its `delegate` `willSelectRowAt`, `didSelectRowAt`, `didDeselectRowAt` and the leading and
 * trailing swipe actions. Methods: `register`, `dequeueReusableCell`, `reloadData`, `reloadRows`, `cellForRow`,
 * `selectRow`, `deselectRow`, `scrollToRow`; `indexPathForSelectedRow` and `indexPathsForSelectedRows` read the
 * selection.
 *
 * A `<ui-table-view-cell>` is a list cell with UITableViewCell's `accessoryType` (`none`, `disclosureIndicator`,
 * `checkmark`, `detailButton` or `detailDisclosureButton`), `cellStyle` (`default`, `subtitle`, `value1` or `value2`:
 * the content `defaultContentConfiguration()` returns), `contentConfiguration` and `prepareForReuse()`.
 */
export default {
  title: 'UI Kit/Organisms/TableView',
  tags: ['autodocs'],
};

const servers = [
  { name: 'web-01', region: 'eu-west', status: 'Running' },
  { name: 'web-02', region: 'eu-west', status: 'Running' },
  { name: 'db-01', region: 'eu-west', status: 'Stopped' },
  { name: 'build-01', region: 'us-east', status: 'Running' },
];
const regions = ['eu-west', 'us-east'];

/** A cell class that sets its style once, as UITableViewCell(style:reuseIdentifier:) does. */
class ValueCell extends UITableViewCell { cellStyle = 'value1'; }
if (!customElements.get('docs-value-cell')) customElements.define('docs-value-cell', ValueCell);
class SubtitleCell extends UITableViewCell { cellStyle = 'subtitle'; }
if (!customElements.get('docs-subtitle-cell')) customElements.define('docs-subtitle-cell', SubtitleCell);

/** Servers grouped by region in rounded groups, each with its status and a chevron. */
export const InsetGrouped = {
  render: (args, context) => {
    const table = new UITableView({ style: 'insetGrouped' });
    table.scrolls = false;
    table.register(ValueCell, 'server');
    const inRegion = (section) => servers.filter((s) => s.region === regions[section]);
    table.dataSource = {
      numberOfSections: () => regions.length,
      numberOfRowsInSection: (tv, section) => inRegion(section).length,
      titleForHeaderInSection: (tv, section) => regions[section],
      cellForRowAt: (tv, indexPath) => {
        const server = inRegion(indexPath.section)[indexPath.row];
        const cell = tv.dequeueReusableCell('server', indexPath);
        const content = cell.defaultContentConfiguration();
        content.text = server.name;
        content.secondaryText = server.status;
        content.image = 'server.rack';
        cell.contentConfiguration = content;
        cell.accessoryType = 'disclosureIndicator';
        return cell;
      },
    };
    table.delegate = { didSelectRowAt: (tv, indexPath) => tv.deselectRow(indexPath, { animated: true }) };
    return panel(table, { appearance: appearanceOf(context), padding: 0, align: 'stretch' });
  },
};

/** Edge to edge on white, each row a title over a subtitle. */
export const Plain = {
  render: (args, context) => {
    const table = new UITableView({ style: 'plain' });
    table.scrolls = false;
    table.register(SubtitleCell, 'server');
    table.dataSource = {
      numberOfRowsInSection: () => servers.length,
      cellForRowAt: (tv, indexPath) => {
        const server = servers[indexPath.row];
        const cell = tv.dequeueReusableCell('server', indexPath);
        const content = cell.defaultContentConfiguration();
        content.text = server.name;
        content.secondaryText = `${server.region} · ${server.status}`;
        cell.contentConfiguration = content;
        return cell;
      },
    };
    return panel(table, { appearance: appearanceOf(context), padding: 0, ground: 'plain', align: 'stretch' });
  },
};

/** One choice ticked: the delegate moves the checkmark to the row the person taps. */
export const Checkmark = {
  render: (args, context) => {
    const sizes = ['1 vCPU, 2 GB', '2 vCPU, 4 GB', '4 vCPU, 8 GB'];
    let chosen = 1;
    const table = new UITableView({ style: 'insetGrouped' });
    table.scrolls = false;
    table.register(UITableViewCell, 'size');
    table.dataSource = {
      numberOfRowsInSection: () => sizes.length,
      titleForHeaderInSection: () => 'Size',
      titleForFooterInSection: () => 'You can change the size later; the server restarts.',
      cellForRowAt: (tv, indexPath) => {
        const cell = tv.dequeueReusableCell('size', indexPath);
        const content = cell.defaultContentConfiguration();
        content.text = sizes[indexPath.row];
        cell.contentConfiguration = content;
        cell.accessoryType = indexPath.row === chosen ? 'checkmark' : 'none';
        return cell;
      },
    };
    table.delegate = { didSelectRowAt: (tv, indexPath) => { chosen = indexPath.row; tv.reloadData(); tv.deselectRow(indexPath, { animated: true }); } };
    return panel(table, { appearance: appearanceOf(context), padding: 0, align: 'stretch' });
  },
};
