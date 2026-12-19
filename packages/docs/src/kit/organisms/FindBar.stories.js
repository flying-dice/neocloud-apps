import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { UIFindInteraction, UIFindSession, UIPlainTextSearching } from '@neocloud/uikit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-find-bar>` and `<ui-find-highlights>`: find (and replace) in a page of text, as UIFindInteraction does it in
 * Notes and Safari.
 *
 * - **`<ui-find-bar>`** is the find navigator: Done, the search field with its "2 of 5" count and clear button, and
 *   the previous and next chevrons; with replace, a second row with a Replace field and button. It sits at the foot of
 *   the window, where the keyboard's accessory bar would be: put it in the window (`<nc-app>`), beside the stack.
 * - **`<ui-find-highlights>`** marks the results in the text: the page dims, each result sits in a clear pill, and the
 *   current one is yellow and lifted. Put it over the `<ui-text-view>` it searches, in a positioned container the
 *   size of the text view; it measures the results from the text view's own layout.
 *
 * Offer find on a screen of text the person reads or edits (a note, a log, a page), from its ⋯ menu ("Find in Note")
 * and ⌘F. Both are driven by a `UIFindInteraction`, whose session searches the text:
 *
 * ```js
 * const interaction = new UIFindInteraction({ makeSession: () => new UIFindSession(new UIPlainTextSearching(note.text)) });
 * interaction.presentFindNavigator(false);   // true shows the Replace row
 * findBar.interaction = interaction;
 * highlights.textView = textView;
 * highlights.session = interaction.session;
 * ```
 *
 * | `<ui-find-bar>` | |
 * | --- | --- |
 * | `interaction` (property) | the UIFindInteraction it shows; it draws nothing until `presentFindNavigator()` |
 * | `shows-replace` | shows the Replace row (as `presentFindNavigator(true)` does) |
 * | `focusSearchField()` | focuses its search field, as presenting the navigator does |
 *
 * | `<ui-find-highlights>` | |
 * | --- | --- |
 * | `textView` (property) | the `<ui-text-view>` whose results it marks |
 * | `session` (property) | the UIFindSession: its `results` and `highlightedIndex` |
 *
 * The bar has no events of its own: typing searches the session, the chevrons call the interaction's `findPrevious()` and
 * `findNext()`, Replace calls the session's `replaceCurrent()`, and Done calls `dismissFindNavigator()`, which ends the
 * session (the interaction's `didEndFindSession` hears it). The session's `onChange` tells you the results changed.
 */
export default {
  title: 'UI Kit/Organisms/Find Bar',
  tags: ['autodocs'],
};

const text = `Migration plan

Move the DNS zone to vos-eu before the mail records, so nothing bounces while the MX records change.

1. Lower the DNS TTLs to 300 the day before.
2. Copy the zone to vos-eu and check that it answers.
3. Switch the name servers at the registrar.
4. Watch the DNS dashboard for an hour, then raise the TTLs again.`;

/** Starts a find session over the note's text and shows it in the bar and the highlights. */
const find = (options) => ref((bar) => {
  // Once the window is on the page, with its text view laid out.
  if (bar && !bar.interaction) requestAnimationFrame(() => startFinding(bar, options));
});
const startFinding = (bar, { query, next = 0, replace = false }) => {
  const app = bar.closest('nc-app, ui-window');
  if (bar.interaction || !app) return;
  const textView = app.querySelector('ui-text-view');
  const highlights = app.querySelector('ui-find-highlights');
  const interaction = new UIFindInteraction({ makeSession: () => new UIFindSession(new UIPlainTextSearching(textView.text)) });
  interaction.presentFindNavigator(replace);
  interaction.session.performSearch(query);
  for (let i = 0; i < next; i++) interaction.findNext();
  bar.interaction = interaction;
  const redrawBar = interaction.session.onChange;
  interaction.session.onChange = () => { redrawBar?.(); highlights.requestUpdate(); };
  highlights.textView = textView;
  highlights.session = interaction.session;
};

const note = (options, context) => screen(html`<nc-stack>
    <nc-screen title="Server Notes"></nc-screen>
    <nc-screen title="" ground="plain">
      <nc-bar-item image="ellipsis.circle" aria-label="More"></nc-bar-item>
      <div style="position:relative;margin:8px 16px">
        <ui-text-view font="body" scroll-enabled="false" editable="false" text=${text}></ui-text-view>
        <ui-find-highlights></ui-find-highlights>
      </div>
    </nc-screen>
  </nc-stack>
  <ui-find-bar ${find(options)}></ui-find-bar>`, { appearance: appearanceOf(context) });

/** Finding "DNS" in a note: the bar counts the results, and the second one is the current, yellow one. */
export const Find = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => note({ query: 'DNS', next: 1 }, context),
};

/** Find and replace: the Replace row under the search field. */
export const FindAndReplace = {
  parameters: screenStory,
  globals: screenGlobals,
  render: (args, context) => note({ query: 'TTLs', replace: true }, context),
};
