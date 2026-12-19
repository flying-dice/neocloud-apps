import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-sheet>`: a view controller presented with UISheetPresentationController. On a phone it rises from the bottom
 * edge to a detent (`medium`, about half the screen, or `large`, nearly all of it, with the screen behind receding);
 * on an iPad it is a centred form sheet. Put it in the app's window (`<nc-app>`), next to the `<nc-stack>` it is
 * presented over, and give it its own `<nc-stack>` and `<nc-screen>` so it has a bar.
 *
 * Use a sheet for a task that stands apart from the screen under it: a form that creates or edits something (New
 * Server, Edit Folder), a picker, details the person glances at and puts away. A form sheet has **Cancel** leading and
 * **Done** (bold) trailing in its bar, and nothing in a bottom toolbar. A sheet the person can pull between sizes shows
 * the grabber. For a few choices use a menu (`<nc-bar-item>` with `<nc-action>`s) rather than a sheet.
 *
 * Present it by adding `presented` (or calling `present()`), and take it away with `dismiss()` or by removing the
 * attribute. A swipe down past the smallest detent, or a tap on the dimmed screen, dismisses it too, unless
 * `is-modal-in-presentation` is set (do that when the form has unsaved changes).
 *
 * | Attribute | |
 * | --- | --- |
 * | `presented` | shown (reflects `present()` and `dismiss()`) |
 * | `detents` | the sizes it can take, smallest first: `medium`, `large` (the default) or a height in points, comma separated |
 * | `selected-detent-identifier` | the detent it is at (the first detent by default) |
 * | `prefers-grabber-visible` | shows the grabber at the top, to drag it between detents |
 * | `largest-undimmed-detent-identifier` | up to this detent the screen behind isn't dimmed and stays usable (Maps) |
 * | `preferred-corner-radius` | the card's corner radius (10 by default) |
 * | `modal-presentation-style` | `automatic` (the default), `pageSheet`, `formSheet`, `fullScreen` or `overFullScreen` |
 * | `is-modal-in-presentation` | a swipe down or a tap outside doesn't dismiss it; fires `didAttemptToDismiss` instead |
 * | `prefers-scrolling-expands-when-scrolled-to-edge` | scrolling its content at a smaller detent grows it first (on by default) |
 * | `dims-background` | dims the screen behind (on by default) |
 *
 * Methods: `present()`, `dismiss()`.
 *
 * Events: `didChangeSelectedDetentIdentifier` ({ identifier }) when the person drags it to another detent;
 * `didDismiss` when it goes away; `didAttemptToDismiss` when `is-modal-in-presentation` stopped a dismissal (ask
 * whether to discard the changes).
 */
export default {
  title: 'UI Kit/Organisms/Sheet',
  tags: ['autodocs'],
};

// A screen's parameters go on each story: the docs page's description replaces the meta's own parameters.
const onScreen = { parameters: screenStory, globals: screenGlobals };

/** The screen the sheets are presented over: a list of servers. */
const servers = html`<nc-stack>
  <nc-screen title="Servers">
    <nc-bar-item system-item="add"></nc-bar-item>
    <nc-list>
      <nc-section header="eu-west">
        <nc-row text="web-01" symbol="server.rack" value="Running" accessory="chevron"></nc-row>
        <nc-row text="web-02" symbol="server.rack" value="Running" accessory="chevron"></nc-row>
        <nc-row text="db-01" symbol="cpu" value="Stopped" accessory="chevron"></nc-row>
      </nc-section>
      <nc-section header="us-east">
        <nc-row text="build-01" symbol="hammer" value="Running" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>`;

/** A form in a large sheet: Cancel and Done in its bar, the fields in inset groups. */
export const FormWithCancelAndDone = {
  ...onScreen,
  render: (args, context) => screen(html`${servers}
    <ui-sheet detents="large" presented>
      <nc-stack>
        <nc-screen title="New Server">
          <nc-bar-item placement="leading" system-item="cancel"></nc-bar-item>
          <nc-bar-item system-item="done"></nc-bar-item>
          <nc-list>
            <nc-section>
              <ui-collection-view-list-cell><ui-text-field placeholder="Name" text="web-03" style="width:100%"></ui-text-field></ui-collection-view-list-cell>
            </nc-section>
            <nc-section header="Placement">
              <nc-row text="Region" value="eu-west" accessory="chevron"></nc-row>
              <nc-row text="Size" value="2 vCPU, 4 GB" accessory="chevron"></nc-row>
            </nc-section>
            <nc-section footer="The server starts again by itself after the host restarts.">
              <nc-row text="Start Automatically" accessory="switch" on></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
};

/** A medium sheet with the grabber: the person can pull it up to large, or down to dismiss it. */
export const Medium = {
  ...onScreen,
  render: (args, context) => screen(html`${servers}
    <ui-sheet detents="medium,large" selected-detent-identifier="medium" prefers-grabber-visible presented>
      <nc-stack>
        <nc-screen title="web-01">
          <nc-bar-item system-item="done"></nc-bar-item>
          <nc-list>
            <nc-section>
              <nc-row text="Status" value="Running"></nc-row>
              <nc-row text="Region" value="eu-west"></nc-row>
              <nc-row text="CPU" value="12%"></nc-row>
              <nc-row text="Memory" value="2.1 GB of 4 GB"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
};

/** A large sheet the person can't swipe away while it has unsaved changes: Cancel asks first. */
export const ModalInPresentation = {
  ...onScreen,
  render: (args, context) => screen(html`${servers}
    <ui-sheet detents="large" is-modal-in-presentation presented>
      <nc-stack>
        <nc-screen title="Edit web-01">
          <nc-bar-item placement="leading" system-item="cancel"></nc-bar-item>
          <nc-bar-item system-item="save"></nc-bar-item>
          <nc-list>
            <nc-section header="Size">
              <nc-row text="1 vCPU, 2 GB"></nc-row>
              <nc-row text="2 vCPU, 4 GB" accessory="checkmark"></nc-row>
              <nc-row text="4 vCPU, 8 GB"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
};
