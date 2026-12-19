import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-content-unavailable-view>`: UIContentUnavailableView, the empty state shown where a list or page has nothing to
 * show: a large grey symbol, a title, a line of explanation and, when there is something to do about it, a button.
 * Its presets: `empty` (yours to fill), `search` ("No Results" with a magnifying glass) and `loading` (a spinner).
 *
 * **In an app** put it in an `<nc-screen>` in place of the list while the list is empty, and keep the screen's bar
 * and its actions: the compose or add item in the bar is still the way to make the first item, so the button here is
 * optional. There is no shell element for it; this is the element to use. A view controller can show the same state
 * in code with `contentUnavailableConfiguration` (a UIContentUnavailableConfiguration).
 *
 * | Attribute | |
 * | --- | --- |
 * | `configuration` | empty (default), search or loading |
 * | `image` | an SF Symbol name (search: magnifyingglass) |
 * | `text` | the title (search: "No Results"; loading: "Loading…") |
 * | `secondary-text` | the explanation |
 * | `button-title` | shows a button |
 * | `button-style` | plain (default), filled, tinted or gray |
 * | `secondary-button-title` | a small plain button under it |
 * | `alignment` | center (default) or natural (leading) |
 *
 * Event: `buttonTapped` when the button is tapped (unless a configuration gave it a primaryAction).
 */
export default {
  title: 'UI Kit/Molecules/ContentUnavailableView',
  tags: ['autodocs'],
};

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), height: 420, align: 'stretch', padding: 0 });

/** An empty list: say what it would hold. The compose item in the bar is how the first note is made, so no button. */
export const Empty = {
  render: (args, context) => frame(html`
    <ui-content-unavailable-view image="text.document" text="No Notes" secondary-text="Notes you write in this folder appear here."
      style="height:100%"></ui-content-unavailable-view>`, context),
};

/** With a button, when the action isn't already in the bar (connecting a first server). */
export const WithButton = {
  render: (args, context) => frame(html`
    <ui-content-unavailable-view image="server.rack" text="No Servers" secondary-text="Connect a server to deploy apps to it."
      button-title="Add Server" button-style="filled" style="height:100%"></ui-content-unavailable-view>`, context),
};

/** `configuration="search"`: a search found nothing. Name what was searched for. */
export const Search = {
  render: (args, context) => frame(html`
    <ui-content-unavailable-view configuration="search" secondary-text="No notes match “kubernetes”. Check the spelling or try a new search."
      style="height:100%"></ui-content-unavailable-view>`, context),
};

/** `configuration="loading"`: the content is on its way. */
export const Loading = {
  render: (args, context) => frame(html`
    <ui-content-unavailable-view configuration="loading" style="height:100%"></ui-content-unavailable-view>`, context),
};
