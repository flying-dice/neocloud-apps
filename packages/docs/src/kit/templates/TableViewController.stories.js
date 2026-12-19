import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { UITableViewCell } from '@neocloud/uikit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-table-view-controller>`: UITableViewController, a view controller whose content is one `UITableView`, driven
 * by UITableView's `dataSource` and `delegate` as in Swift (`numberOfRowsInSection`, `cellForRowAt`,
 * `didSelectRowAt`). It makes the table, fills itself with it, picks the ground for the table's style (white for
 * plain, grey for grouped and insetGrouped) and deselects the selected row each time it comes back on screen.
 *
 * **In an app, use `<nc-screen>` with an `<nc-list>`**: rows as markup your framework renders from its state, with
 * the house's rows. Reach for this controller when porting a Swift screen that is written against UITableView's data
 * source, or when the rows come from a data source object rather than markup.
 *
 * It is created in code (`new UITableViewController({ style: 'insetGrouped' })`) or in markup, then configured
 * through `tableView`: `register(UITableViewCell, 'cell')`, `dataSource`, `delegate`. The table's style is
 * fixed when it is made (in markup, set `tableView.style_` before the controller is on screen).
 *
 * Attributes: as `<ui-view-controller>` (`title`, `view-background-color`, its bar slots). Properties: `tableView`,
 * `clearsSelectionOnViewWillAppear` (true by default). Events: those of the table view's delegate, as calls.
 */
export default {
  title: 'UI Kit/Templates/TableViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const sections = [
  { title: 'Running', rows: [['vos-dev', '12 apps'], ['vos-staging', '9 apps']] },
  { title: 'Stopped', rows: [['build-01', 'Idle']] },
];

/** Configures the controller's table: an inset grouped list of servers, from a data source. */
const serversTable = (style) => (controller) => {
  if (!controller) return;
  const table = controller.tableView;
  table.style_ = style;
  table.register(UITableViewCell, 'server');
  table.dataSource = {
    numberOfSections: () => sections.length,
    numberOfRowsInSection: (tableView, section) => sections[section].rows.length,
    titleForHeaderInSection: (tableView, section) => sections[section].title,
    cellForRowAt: (tableView, indexPath) => {
      const cell = tableView.dequeueReusableCell('server', indexPath);
      const [name, detail] = sections[indexPath.section].rows[indexPath.row];
      const content = cell.defaultContentConfiguration();
      content.text = name;
      content.secondaryText = detail;
      content.image = 'server.rack';
      cell.contentConfiguration = content;
      cell.accessoryType = 'disclosureIndicator';
      // A grouped section's last row ends at the group's edge, with no separator of its own.
      cell.separatorHidden = style !== 'plain' && indexPath.row === sections[indexPath.section].rows.length - 1;
      return cell;
    },
  };
  table.delegate = { didSelectRowAt: (tableView, indexPath) => tableView.deselectRow(indexPath, true) };
};

/** An inset grouped table of servers in two sections, on the grey ground it picks for that style. */
export const InsetGrouped = {
  render: (args, context) => screen(html`
    <ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <ui-table-view-controller title="Servers" ${ref(serversTable('insetGrouped'))}>
        <ui-bar-button-item slot="trailing-items" system-item="add" accessibility-label="Add Server"></ui-bar-button-item>
      </ui-table-view-controller>
    </ui-navigation-controller>`, { appearance: appearanceOf(context) }),
};

/** The plain style: rows edge to edge on white. */
export const Plain = {
  render: (args, context) => screen(html`
    <ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <ui-table-view-controller title="Servers" ${ref(serversTable('plain'))}></ui-table-view-controller>
    </ui-navigation-controller>`, { appearance: appearanceOf(context) }),
};
