import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-search-bar>`: UISearchBar, a search field with an optional Cancel button, prompt and scope bar. On its own it
 * draws a hairline above and below; held by a screen's navigation item (`slot="search"`) it sits on the bar's ground.
 *
 * **In an app, use `<nc-search>`** in an `<nc-screen>`: it is this element placed under the screen's title on the
 * page's ground, with the house spacing (10 pt below the bar, the first header close under it), dictation through
 * its microphone where the browser can, and a plain `search` event ({ text }). Use the raw element where there is
 * no screen bar: in a sheet or popover you build yourself, with a scope bar, or with a prompt above the field.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text` | the search text |
 * | `placeholder` | "Search" by default; name what is searched ("Search Notes") |
 * | `prompt` | a line of text above the field |
 * | `shows-cancel-button` | a Cancel button beside the field (grey until editing) |
 * | `shows-bookmark-button` | a button at the field's end while it is empty (the dictation microphone) |
 * | `bookmark-image`, `bookmark-label` | that button's symbol and label (microphone.fill, "Dictate") |
 * | `shows-scope-bar`, `scope-button-titles` | a segmented control under the field; titles comma-separated |
 * | `selected-scope-button-index` | the chosen scope |
 * | `search-bar-style` | default, prominent or minimal |
 * | `is-enabled` | `is-enabled="false"` dims it |
 *
 * Events (UISearchBarDelegate's names): `textDidChange` ({ text }), `searchButtonClicked` (Return),
 * `cancelButtonClicked`, `bookmarkButtonClicked`, `textDidBeginEditing`, `textDidEndEditing`,
 * `selectedScopeButtonIndexDidChange` ({ selectedScope }). A `delegate` object receives the same calls.
 */
export default {
  title: 'UI Kit/Molecules/SearchBar',
  tags: ['autodocs'],
};

const frame = (content, context) => panel(html`<div style="width:402px">${content}</div>`, { appearance: appearanceOf(context), padding: 0, ground: 'plain' });

/** Empty, with its placeholder. */
export const Default = {
  render: (args, context) => frame(html`<ui-search-bar placeholder="Search Notes"></ui-search-bar>`, context),
};

/** With text and the Cancel button, as while searching. */
export const Searching = {
  render: (args, context) => frame(html`<ui-search-bar placeholder="Search Notes" text="release" shows-cancel-button></ui-search-bar>`, context),
};

/** A scope bar narrows the search: here which kind of item to look in. */
export const ScopeBar = {
  render: (args, context) => frame(html`<ui-search-bar placeholder="Search" shows-scope-bar scope-button-titles="All, Notes, Folders"
    selected-scope-button-index="1"></ui-search-bar>`, context),
};

/** `prompt`: a line above the field, saying where the search looks. */
export const Prompt = {
  render: (args, context) => frame(html`<ui-search-bar prompt="Searching vos-dev" placeholder="Search Services"></ui-search-bar>`, context),
};

/** `shows-bookmark-button`: the microphone at the field's end while it is empty. */
export const Dictation = {
  render: (args, context) => frame(html`<ui-search-bar placeholder="Search Notes" shows-bookmark-button></ui-search-bar>`, context),
};

/** `is-enabled="false"`: the field takes no focus or text (nothing to search yet). It looks the same as an enabled one. */
export const Disabled = {
  render: (args, context) => frame(html`<ui-search-bar placeholder="Search Notes" is-enabled="false"></ui-search-bar>`, context),
};
