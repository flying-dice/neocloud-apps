import { html } from 'lit';
import { panel, screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-toolbar>`: UIToolbar, the bar of buttons along the foot of a screen, on the bar material with a hairline above.
 * Its children are `<ui-bar-button-item>`s; a `system-item="flexibleSpace"` between them pushes them apart and
 * `fixedSpace` (with `width`) keeps a set gap.
 *
 * **When a toolbar is right.** In the house style a screen's actions live in its bar at the top, the primary action
 * outermost, with a ⋯ menu for the rest: not in a bottom toolbar. A toolbar is right only for a screen with several
 * actions that act on a selection: Notes or Mail in edit mode, where Move and Delete apply to the rows the person has
 * ticked. Don't use one for one or two actions on the whole screen.
 *
 * In an app the toolbar belongs to the stack: give `<nc-stack>` the `toolbar` attribute and each screen its toolbar
 * items as `<nc-bar-item placement="toolbar">` (see SelectionActions). Use `<ui-toolbar>` itself only in a layout of
 * your own.
 *
 * | Attribute | |
 * | --- | --- |
 * | `bar-position` | `bottom` (the default: pads by the home indicator's safe area), `top`, `topAttached` or `any` |
 * | `appearance` | `default` (the bar material), `opaque` or `transparent` |
 * | `bar-tint-color` | the fill when `appearance="opaque"` (systemBackground by default) |
 * | `at-scroll-edge` | transparent, as when the content's end is above the bar |
 */
export default {
  title: 'UI Kit/Organisms/Toolbar',
  tags: ['autodocs'],
};

/** Move at the leading edge and Delete at the trailing edge, pushed apart by a flexible space. */
export const Default = {
  render: (args, context) => panel(html`<ui-toolbar style="width:402px">
      <ui-bar-button-item title="Move"></ui-bar-button-item>
      <ui-bar-button-item system-item="flexibleSpace"></ui-bar-button-item>
      <ui-bar-button-item system-item="trash"></ui-bar-button-item>
    </ui-toolbar>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain' }),
};

/** Three actions on a selection, spread evenly. */
export const ThreeActions = {
  render: (args, context) => panel(html`<ui-toolbar style="width:402px">
      <ui-bar-button-item title="Move"></ui-bar-button-item>
      <ui-bar-button-item system-item="flexibleSpace"></ui-bar-button-item>
      <ui-bar-button-item title="Restart"></ui-bar-button-item>
      <ui-bar-button-item system-item="flexibleSpace"></ui-bar-button-item>
      <ui-bar-button-item system-item="trash"></ui-bar-button-item>
    </ui-toolbar>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain' }),
};

/** Nothing selected yet: the actions are disabled until the person ticks a row. */
export const Disabled = {
  render: (args, context) => panel(html`<ui-toolbar style="width:402px">
      <ui-bar-button-item title="Move" disabled></ui-bar-button-item>
      <ui-bar-button-item system-item="flexibleSpace"></ui-bar-button-item>
      <ui-bar-button-item system-item="trash" disabled></ui-bar-button-item>
    </ui-toolbar>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain' }),
};

/**
 * The one place for a toolbar: a screen in edit mode, its rows ticked, and the actions that apply to them along the
 * foot. The stack has `toolbar`; the screen's toolbar items are `<nc-bar-item placement="toolbar">`. Done, which ends
 * the selection, stays in the bar at the top.
 */
export const SelectionActions = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => screen(html`<nc-stack toolbar>
      <nc-screen title="2 Selected">
        <nc-bar-item system-item="done"></nc-bar-item>
        <nc-bar-item placement="toolbar" title="Move"></nc-bar-item>
        <nc-bar-item placement="toolbar" system-item="flexibleSpace"></nc-bar-item>
        <nc-bar-item placement="toolbar" system-item="trash"></nc-bar-item>
        <nc-list editing allows-multiple-selection-during-editing>
          <nc-section header="Runbooks">
            <ui-collection-view-list-cell configuration="subtitleCell" text="Restarting web-01" secondary-text="Today · Drain the server first" accessories="multiselect" selected></ui-collection-view-list-cell>
            <ui-collection-view-list-cell configuration="subtitleCell" text="Rotating certificates" secondary-text="Yesterday · Every 90 days" accessories="multiselect"></ui-collection-view-list-cell>
            <ui-collection-view-list-cell configuration="subtitleCell" text="Restoring db-01" secondary-text="Monday · From the nightly backup" accessories="multiselect" selected></ui-collection-view-list-cell>
            <ui-collection-view-list-cell configuration="subtitleCell" text="Scaling the build pool" secondary-text="12 Dec · Add two runners" accessories="multiselect"></ui-collection-view-list-cell>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>`, { appearance: appearanceOf(context) }),
};
