import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-list-section>`: one section of a list (an NSCollectionLayoutSection of a list layout), inside a
 * `<ui-collection-view>`: its rows, with an optional header above them and footer below. How it looks follows the
 * collection view's `list-appearance`:
 *
 * - **insetGrouped**: rounded groups on the grey ground, the house default (Settings, Mail's mailboxes, a Notes
 *   folder list). Headers are small grey capitals; footers are grey sentences under the group.
 * - **grouped**: rows edge to edge on the grey ground, with a hairline above and below each group.
 * - **plain**: edge to edge on white, with headers that stick to the top as the list scrolls (a list of messages).
 * - **sidebar**: an iPad sidebar's sections, with bold headers that can collapse (`collapsible`).
 *
 * **In an app, use the shell:** `<nc-list>` (with `appearance`) holding `<nc-section header footer>` and `<nc-row>`s
 * is the house way to write a list. `nc-section` is this element, keeping its last row's separator off whatever the
 * framework adds or removes. Use `ui-list-section` directly only inside a raw `<ui-collection-view>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `header` | the header's text (sentence case: the list draws grouped headers in capitals) |
 * | `footer` | the footer's text: a sentence explaining the rows above |
 * | `header-style` | `automatic`, or `prominent` / `extraProminent` for a large header in an inset-grouped list |
 * | `header-mode` | `supplementary` (the default) or `none` |
 * | `collapsible` | a sidebar header with a chevron that shows and hides the rows |
 * | `expanded` | whether a collapsible section's rows are shown (on by default) |
 * | `slot="header"` / `slot="footer"` children | your own header or footer view in place of the text |
 *
 * Its rows (`<ui-collection-view-list-cell>`, or `<nc-row>` in the shell) fire `didSelectItem` and `didDeselectItem`.
 */
export default {
  title: 'UI Kit/Organisms/List Section',
  tags: ['autodocs'],
};

const list = (appearance, sections, context, ground = 'grouped') => panel(
  html`<ui-collection-view list-appearance=${appearance} scrolls="false" style="width:100%">${sections}</ui-collection-view>`,
  { appearance: appearanceOf(context), padding: 0, ground, align: 'stretch' });

/** Rounded groups on the grey ground: the house default. Headers and footers sit inside the group's margins. */
export const InsetGrouped = {
  render: (args, context) => list('insetGrouped', html`
    <ui-list-section header="Server">
      <ui-collection-view-list-cell text="Host" accessories="label:vos-dev.neocloud.dev"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Region" accessories="label:Frankfurt disclosureIndicator"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Containers" accessories="label:12 disclosureIndicator"></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="Backups" footer="Backups run every night at 02:00 and are kept for 30 days.">
      <ui-collection-view-list-cell text="Nightly Backups" accessories="checkmark"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Last Backup" accessories="label:Today%2C%2002%3A00"></ui-collection-view-list-cell>
    </ui-list-section>`, context),
};

/** Edge-to-edge groups on the grey ground, a hairline above and below each. */
export const Grouped = {
  render: (args, context) => list('grouped', html`
    <ui-list-section header="Notifications" footer="Alerts appear on this device when a container stops or a certificate is about to expire.">
      <ui-collection-view-list-cell text="Container Alerts" accessories="disclosureIndicator"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Certificate Alerts" accessories="disclosureIndicator"></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="About">
      <ui-collection-view-list-cell text="Version" accessories="label:4.2"></ui-collection-view-list-cell>
    </ui-list-section>`, context),
};

/** Edge to edge on white, with plain headers: a list of items rather than of places or settings. */
export const Plain = {
  render: (args, context) => list('plain', html`
    <ui-list-section header="Today">
      <ui-collection-view-list-cell configuration="subtitleCell" text="Migration plan" secondary-text="09:41  Move the DNS zone before the mail records"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell configuration="subtitleCell" text="Backup schedule" secondary-text="08:12  Nightly at 02:00, kept for 30 days"></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="Previous 7 Days">
      <ui-collection-view-list-cell configuration="subtitleCell" text="Certificates to renew" secondary-text="Monday  api, mail and the status page"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell configuration="subtitleCell" text="Container limits" secondary-text="Sunday  Raise the build runner to 4 GB"></ui-collection-view-list-cell>
    </ui-list-section>`, context, 'plain'),
};

/** An iPad sidebar's sections: bold headers, and a collapsible one with its chevron. */
export const Sidebar = {
  render: (args, context) => list('sidebar', html`
    <ui-list-section>
      <ui-collection-view-list-cell text="All Notes" image="note.text"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Shared" image="person.2"></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="Folders" collapsible>
      <ui-collection-view-list-cell text="Server Notes" image="folder"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Runbooks" image="folder"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Assistants" image="folder"></ui-collection-view-list-cell>
    </ui-list-section>
    <ui-list-section header="Archived" collapsible .isExpanded=${false}>
      <ui-collection-view-list-cell text="2025" image="archivebox"></ui-collection-view-list-cell>
    </ui-list-section>`, context),
};

/** A prominent header: a section that starts a part of the screen, in an inset-grouped list. */
export const ProminentHeader = {
  render: (args, context) => list('insetGrouped', html`
    <ui-list-section header="Assistants" header-style="prominent">
      <ui-collection-view-list-cell text="Release Notes Writer" image="pencil" accessories="disclosureIndicator"></ui-collection-view-list-cell>
      <ui-collection-view-list-cell text="Incident Summariser" image="megaphone" accessories="disclosureIndicator"></ui-collection-view-list-cell>
    </ui-list-section>`, context),
};

/** The house way: the same inset-grouped list written with the shell's `nc-list`, `nc-section` and `nc-row`. */
export const WithTheShell = {
  render: (args, context) => panel(html`
    <nc-list style="width:100%">
      <nc-section header="Folders" footer="Notes in Server Notes are shared with everyone on the team.">
        <nc-row text="Server Notes" symbol="folder" value="4" accessory="chevron"></nc-row>
        <nc-row text="Runbooks" symbol="folder" value="12" accessory="chevron"></nc-row>
        <nc-row text="Recently Deleted" symbol="trash" value="2" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>`, { appearance: appearanceOf(context), padding: 0, align: 'stretch' }),
};
