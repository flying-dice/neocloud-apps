import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-tab-group>`: NCTabGroup, a tab that holds tabs: a section of the iPad's sidebar (Projects, with each project
 * under it) that is one tab in a phone's tab bar. Its `<nc-tab>` children are its tabs. With a
 * `<nc-navigation-controller>` child (its managing navigation controller), the group is one stack: the stack's first
 * screen is the group's own, and choosing a child tab pushes that tab's screen onto it.
 *
 * **In an app** use it in a `<nc-tab-bar-controller>` for a section whose items are themselves places (projects,
 * notebooks). On a phone it shows as one tab, so keep a list of its children on the group's own screen.
 *
 * | Attribute | |
 * | --- | --- |
 * | `identifier`, `title`, `image`, `subtitle`, `badge-value`, `is-enabled`, `is-hidden` | as `<nc-tab>` |
 * | `sidebar-appearance` | automatic, inline or rootSection (how the sidebar shows it) |
 * | `allows-reordering` | the person can reorder its tabs in the sidebar |
 *
 * Properties: `childTabs` (Swift's `children`), `selectedChild`, `managingNavigationController`, `sidebarActions`
 * (UIActions as rows after its tabs: "New Project"), `displayOrderIdentifiers`.
 */
export default {
  title: 'NC Kit/Templates/TabGroup',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

/** The group's own screen: its projects, as a list of places. */
const projects = html`
  <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
    <nc-view-controller title="Projects" view-background-color="systemGroupedBackground">
      <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="New Project"></nc-bar-button-item>
      <nc-collection-view list-appearance="insetGrouped" scrolls="false">
        <nc-list-section>
          <nc-collection-view-list-cell text="NeoCloud" image="folder" accessories="label:12 disclosureIndicator"></nc-collection-view-list-cell>
          <nc-collection-view-list-cell text="Website" image="folder" accessories="label:4 disclosureIndicator" separator-hidden></nc-collection-view-list-cell>
        </nc-list-section>
      </nc-collection-view>
    </nc-view-controller>
  </nc-navigation-controller>`;

const recent = html`
  <nc-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
    <nc-view-controller title="Recent" view-background-color="systemGroupedBackground">
      <nc-collection-view list-appearance="insetGrouped" scrolls="false">
        <nc-list-section>
          <nc-collection-view-list-cell configuration="subtitleCell" text="Move DNS to the native module" secondary-text="NeoCloud · Done" secondary-text-color="secondaryLabel" separator-hidden></nc-collection-view-list-cell>
        </nc-list-section>
      </nc-collection-view>
    </nc-view-controller>
  </nc-navigation-controller>`;

/** A child tab's screen, pushed onto the group's stack when it is chosen. */
const project = (title) => html`
  <nc-view-controller title=${title} view-background-color="systemGroupedBackground">
    <nc-bar-button-item slot="trailing-items" system-item="add" accessibility-label="New Issue"></nc-bar-button-item>
    <nc-collection-view list-appearance="insetGrouped" scrolls="false">
      <nc-list-section header="In Progress">
        <nc-collection-view-list-cell text="Developer docs Storybook" separator-hidden></nc-collection-view-list-cell>
      </nc-list-section>
    </nc-collection-view>
  </nc-view-controller>`;

/** On a phone the group is one tab, showing its own screen: the list of its projects. */
export const Default = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="projects">
      <nc-tab-group identifier="projects" title="Projects" image="square.stack.3d.up">
        ${projects}
        <nc-tab identifier="neocloud" title="NeoCloud" image="folder">${project('NeoCloud')}</nc-tab>
        <nc-tab identifier="website" title="Website" image="folder">${project('Website')}</nc-tab>
      </nc-tab-group>
      <nc-tab identifier="recent" title="Recent" image="clock">${recent}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};

/** A child tab selected: its screen is pushed on the group's stack, with a back button to the group's list. */
export const ChildSelected = {
  render: (args, context) => screen(html`
    <nc-tab-bar-controller selected-tab="neocloud">
      <nc-tab-group identifier="projects" title="Projects" image="square.stack.3d.up">
        ${projects}
        <nc-tab identifier="neocloud" title="NeoCloud" image="folder">${project('NeoCloud')}</nc-tab>
        <nc-tab identifier="website" title="Website" image="folder">${project('Website')}</nc-tab>
      </nc-tab-group>
      <nc-tab identifier="recent" title="Recent" image="clock">${recent}</nc-tab>
    </nc-tab-bar-controller>`, { appearance: appearanceOf(context) }),
};
