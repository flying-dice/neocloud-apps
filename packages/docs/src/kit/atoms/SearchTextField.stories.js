import { html } from 'lit';
import { panel, appearanceOf } from '../../frames.js';

const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch', ground: 'plain' });

/**
 * `<ui-search-text-field>`: UISearchTextField, the rounded grey field with a magnifying glass. A screen's search goes
 * under its title: use the shell's `<nc-search>` in an `<nc-screen>`, which places this field in the bar and fires
 * `search` ({ text }). Use the raw field only for a search inside a view of your own (a filter at the top of a popover
 * or sheet).
 *
 * It is a `<ui-text-field>` with search defaults: placeholder "Search", a clear button while editing, the Search
 * return key.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text` | the search text |
 * | `placeholder` | "Search" by default; name what is searched ("Search Notes") |
 * | `clear-button-mode` | `whileEditing` (default), `always`, `unlessEditing`, `never` |
 * | `disabled` | can't be edited (it is drawn unchanged) |
 *
 * Events: `editingChanged` ({ text }) as the person types or clears, `primaryActionTriggered` on Return,
 * `editingDidBegin` and `editingDidEnd` ({ text }).
 */
export default {
  title: 'UI Kit/Atoms/SearchTextField',
  tags: ['autodocs'],
  render: (args, context) => frame(html`<ui-search-text-field placeholder=${args.placeholder} text=${args.text} ?disabled=${args.disabled}
    aria-label=${args.placeholder}></ui-search-text-field>`, context),
  args: { placeholder: 'Search Notes', text: '', disabled: false },
};

export const Default = {};
export const WithText = { args: { text: 'postgres' } };
/** The clear button shows all the time, not only while editing. */
export const AlwaysClearable = {
  render: (args, context) => frame(html`<ui-search-text-field placeholder="Search Servers" text="staging" clear-button-mode="always"></ui-search-text-field>`, context),
};