import { html } from 'lit';
import { mailboxes, inboxRef } from './mail-app.js';
import { screen, screenStory, appearanceOf } from '../frames.js';

/**
 * The iPad layout: columns side by side. Mail, Notes and Reminders put a **sidebar** of places beside the list and the
 * item (three columns in landscape); Settings and Contacts put their list beside the page it opens (two columns). On a
 * phone the same app is one stack.
 *
 * The shell has no split view of its own yet (the style guide's open question), but its stacks work as the columns of
 * the kit's `<nc-split-view-controller>`: give each column an `<nc-stack>` in its slot (`primary`, `supplementary`,
 * `secondary`), and the phone its own stack in `compact`, which is the one shown at compact width. Inside, everything is
 * the shell's: `nc-screen`, an `nc-list` for the places (white rows in rounded groups on the grey ground, the default
 * `insetGrouped`, as on the phone: style guide rule 19, not the sidebar style), and `current` on the open place's row, so
 * it stays highlighted beside its content.
 *
 * | SwiftUI | NeoCloud |
 * | --- | --- |
 * | `NavigationSplitView { sidebar } detail: { … }` | `<nc-split-view-controller>` with `slot="primary"` and `slot="secondary"` stacks |
 * | `NavigationSplitView { sidebar } content: { … } detail: { … }` | `split-style="tripleColumn"`, with a `slot="supplementary"` stack |
 * | `List(selection: $mailbox)` in the sidebar, `.listStyle(.sidebar)` | `nc-list` (insetGrouped: the house places column), `current` on the selected row |
 * | `columnVisibility`, `.navigationSplitViewStyle(.balanced)` | `preferred-display-mode`, `preferred-split-behavior` |
 * | collapsing to a stack in compact width | the `compact` slot's `nc-stack` |
 *
 * Three columns follow iPadOS Notes (style guide rule 19): at rest the places are hidden and the list sits beside the
 * item; the sidebar button the split view puts at the leading edge of the list's bar shows them. The item's bar has the
 * expand button (`arrow.up.left.and.arrow.down.right`, "Full Screen") at its leading edge, which gives the item the
 * whole window (`displayMode = 'secondaryOnly'`, back to `'oneBesideSecondary'` with the collapse arrows), and the
 * primary action, compose, outermost at its trailing edge, whether an item is open or not (rule 20).
 *
 * ```svelte
 * <nc-app>
 *   <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="oneBesideSecondary"
 *     displayMode={expanded ? 'secondaryOnly' : 'oneBesideSecondary'}>
 *     <nc-stack slot="primary"><nc-screen title="Mailboxes">…sidebar…</nc-screen></nc-stack>
 *     <nc-stack slot="supplementary"><nc-screen title={mailbox.title} ground="plain">…messages…</nc-screen></nc-stack>
 *     <nc-stack slot="secondary"><nc-screen title="" ground="plain">…the message…</nc-screen></nc-stack>
 *     <nc-stack slot="compact">…the phone's screens, as on a phone…</nc-stack>
 *   </nc-split-view-controller>
 * </nc-app>
 * ```
 *
 * The house look holds in every column: solid bars with small titles, search on the ground of the list it filters.
 */
export default {
  title: 'Patterns/iPad split view',
  tags: ['autodocs'],
};

/** An 11-inch iPad Pro in landscape. */
const IPAD = { name: 'iPad (1194 × 834)', styles: { width: '1194px', height: '834px' }, type: 'tablet' };
const ipad = { parameters: { ...screenStory, viewport: { options: { ipad: IPAD } } }, globals: { viewport: { value: 'ipad', isRotated: false } } };
const padScreen = (content, context) => screen(content, { appearance: appearanceOf(context), idiom: 'pad', width: 1194, height: 834 });

const sidebar = html`
  <nc-stack slot="primary">
    <nc-screen title="Mailboxes">
      <nc-list>
        <nc-section header="iCloud">
          ${mailboxes.map((box) => html`<nc-row text=${box.title} symbol=${box.symbol} value=${box.count ? String(box.count) : ''} ?current=${box.id === 'inbox'}></nc-row>`)}
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`;

const message = html`
  <nc-stack slot="secondary">
    <nc-screen title="" ground="plain">
      <nc-bar-item placement="leading" image="arrow.up.left.and.arrow.down.right" aria-label="Full Screen"></nc-bar-item>
      <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
      <nc-bar-item image="arrowshape.turn.up.left" aria-label="Reply"></nc-bar-item>
      <nc-bar-item system-item="trash" aria-label="Trash"></nc-bar-item>
      <nc-content>
        <p class="nc-meta">Shockwave · Today at 09:41</p>
        <h1>Cluster upgrade tonight</h1>
        <hr>
        <p>The control plane moves to the new release at 22:00. Expect a minute or two without the API while it restarts.</p>
      </nc-content>
    </nc-screen>
  </nc-stack>`;

const inbox = () => html`
  <nc-stack slot="supplementary">
    <nc-screen title="Inbox" ground="plain">
      <nc-search placeholder="Search"></nc-search>
      <nc-collection-view list-appearance="plain" scrolls="false" ${inboxRef()}></nc-collection-view>
    </nc-screen>
  </nc-stack>`;

const mail = (displayMode) => (args, context) => padScreen(html`
  <nc-split-view-controller split-style="tripleColumn" preferred-display-mode=${displayMode}>
    ${sidebar}${inbox()}${message}
  </nc-split-view-controller>`, context);

/** Mail on an iPad at rest: the Inbox beside the open message, the mailboxes hidden behind the sidebar button. */
export const AtRest = { ...ipad, render: mail('oneBesideSecondary') };

/** After the sidebar button: the mailboxes, the Inbox's messages and the open message, side by side. */
export const ThreeColumns = { ...ipad, render: mail('twoBesideSecondary') };

/** Settings on an iPad: the list of pages beside the open page, the open page's row highlighted. */
export const TwoColumns = {
  ...ipad,
  render: (args, context) => padScreen(html`
    <nc-split-view-controller preferred-display-mode="oneBesideSecondary">
      <nc-stack slot="primary">
        <nc-screen title="Settings">
          <nc-search placeholder="Search"></nc-search>
          <nc-list>
            <nc-section>
              <nc-row text="Wi-Fi" symbol="wifi" tile="systemBlue" value="Office"></nc-row>
              <nc-row text="Bluetooth" symbol="bluetooth" tile="systemBlue" value="On"></nc-row>
            </nc-section>
            <nc-section>
              <nc-row text="General" symbol="gearshape.fill" tile="systemGray" current></nc-row>
              <nc-row text="Display & Brightness" symbol="sun.max.fill" tile="systemBlue"></nc-row>
              <nc-row text="Notifications" symbol="bell.fill" tile="systemRed"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
      <nc-stack slot="secondary">
        <nc-screen title="General">
          <nc-list>
            <nc-section><nc-row text="About" accessory="chevron"></nc-row></nc-section>
            <nc-section>
              <nc-row text="Date & Time" accessory="chevron"></nc-row>
              <nc-row text="Keyboard" accessory="chevron"></nc-row>
              <nc-row text="Language & Region" accessory="chevron"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </nc-split-view-controller>`, context),
};

/** The same app on a phone: compact width shows only the `compact` stack, the app as a phone has it. */
export const OnAPhone = {
  parameters: screenStory,
  globals: { viewport: { value: 'mobile', isRotated: false } },
  render: (args, context) => screen(html`
    <nc-split-view-controller split-style="tripleColumn" preferred-display-mode="twoBesideSecondary">
      ${sidebar}
      ${message}
      <nc-stack slot="compact">
        <nc-screen title="Mailboxes">
          <nc-bar-item system-item="compose" aria-label="New Message"></nc-bar-item>
          <nc-list>
            <nc-section header="iCloud">
              ${mailboxes.map((box) => html`<nc-row text=${box.title} symbol=${box.symbol} value=${box.count ? String(box.count) : ''} accessory="chevron"></nc-row>`)}
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </nc-split-view-controller>`, { appearance: appearanceOf(context) }),
};
