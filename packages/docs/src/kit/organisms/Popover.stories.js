import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-popover>`: a view controller presented with UIModalPresentationStyle.popover. It floats over the screen with an
 * arrow pointing at what opened it (its source), and goes away when the person taps outside it. Put it in the app's
 * window (`<nc-app>`), next to the `<nc-stack>`, and its content inside it.
 *
 * Use a popover for a small, glanceable panel tied to one control: where a server's memory goes, from its Memory row;
 * a formatting panel from a button. It is not for a list of commands (use a menu: `<nc-bar-item>` with `<nc-action>`s) or
 * for a task with Cancel and Done (use a `<ui-sheet>`).
 *
 * Point it at its source with `source-selector` (a CSS selector, looked up in the window) or the `source` property
 * (an element). Add `presented` (or call `present()`) to show it, and `dismiss()` to take it away.
 *
 * | Attribute | |
 * | --- | --- |
 * | `presented` | shown (reflects `present()` and `dismiss()`) |
 * | `source-selector` | a selector for the element it points at |
 * | `permitted-arrow-directions` | `any` (the default), `up` (it hangs below the source) or `down` (it sits above it) |
 * | `preferred-content-width` | its width in points (320 by default) |
 * | `preferred-content-height` | its height in points (by default its content's, up to the window less 80) |
 * | `popover-background-color` | its fill (systemBackground, elevated, by default) |
 * | `overlay` | no arrow: a translucent panel above the source, as the compact date picker's calendar |
 *
 * Properties: `source` (the element it points at), `sourceRect` (a { origin, size } rectangle within the source).
 * Methods: `present()`, `dismiss()`. Event: `didDismiss` when it goes away.
 */
export default {
  title: 'UI Kit/Organisms/Popover',
  tags: ['autodocs'],
};

// A screen's parameters go on each story: the docs page's description replaces the meta's own parameters.
const onScreen = { parameters: screenStory, globals: screenGlobals };

/** Tapping the server's Usage row shows where its memory goes, in a popover below the row. */
export const BelowItsSource = {
  ...onScreen,
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="web-01">
        <nc-list>
          <nc-section>
            <nc-row text="Status" value="Running"></nc-row>
            <nc-row id="memory" text="Memory" value="2.1 GB of 4 GB"></nc-row>
          </nc-section>
          <nc-section header="Recent Activity">
            <nc-row text="Deployed release 2.4.1" subtitle="Today, 09:12"></nc-row>
            <nc-row text="Restarted" subtitle="Yesterday, 18:40"></nc-row>
            <nc-row text="Certificate renewed" subtitle="Monday, 03:00"></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
    <ui-popover source-selector="#memory" permitted-arrow-directions="up" preferred-content-width="280" presented>
      <nc-list appearance="plain">
        <nc-section>
          <nc-row text="App" value="1.4 GB"></nc-row>
          <nc-row text="Cache" value="0.5 GB"></nc-row>
          <nc-row text="System" value="0.2 GB"></nc-row>
        </nc-section>
      </nc-list>
    </ui-popover>`, { appearance: appearanceOf(context) }),
};

/** With `permitted-arrow-directions="down"` it sits above its source, the arrow pointing down at it. */
export const AboveItsSource = {
  ...onScreen,
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Notebook">
        <nc-list>
          <nc-section header="Pages">
            <nc-row text="Release checklist" subtitle="Edited today"></nc-row>
            <nc-row text="Incident review" subtitle="Edited yesterday"></nc-row>
          </nc-section>
          <nc-section>
            <nc-row id="storage" text="Storage" value="152 MB"></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>
    </nc-stack>
    <ui-popover source-selector="#storage" permitted-arrow-directions="down" preferred-content-width="260" presented>
      <nc-list appearance="plain">
        <nc-section>
          <nc-row text="Pages" value="12 MB"></nc-row>
          <nc-row text="Attachments" value="140 MB"></nc-row>
        </nc-section>
      </nc-list>
    </ui-popover>`, { appearance: appearanceOf(context) }),
};
