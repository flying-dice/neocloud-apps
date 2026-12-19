import { html } from 'lit';
import { panel, appearanceOf } from '../frames.js';

/**
 * `<nc-row>`: a list row. Give it what it needs and no more: most rows are a symbol, a name and a chevron, or a title
 * over a second line.
 *
 * | Attribute | |
 * | --- | --- |
 * | `text` | the row's title |
 * | `subtitle` | a second line, in grey (an item: when, then the start of its text) |
 * | `value` | trailing grey text: a count, the current choice |
 * | `symbol` | an SF Symbol before the title, in the tint |
 * | `tile` | with `symbol`: a colour (`systemBlue`, `systemGreen`, …) for Settings' white-on-colour icon |
 * | `image` | a picture (a URL) before the title |
 * | `accessory` | `chevron` (it opens something), `checkmark` (the chosen one), `detail` (ⓘ), `switch` (with `on`); in an `editing` list, `delete` (⊖) or `insert` (⊕) |
 * | `on` | a switch row's state |
 * | `action` | the title in the tint: a button row (Add Folder) |
 * | `destructive` | the title in red: a destructive action, in its own section at the end |
 * | `disabled` | dimmed, can't be chosen |
 * | `current` | the open row (beside the content on an iPad) |
 *
 * A tap fires `select`, on the ⓘ too; a switch fires `change` ({ on }).
 *
 * Children: a field or control in the row's content (`<nc-row><nc-text-field></nc-text-field></nc-row>`, a slider, a
 * segmented control), or at its end in `slot="accessory"` (`<nc-stepper slot="accessory">`, a date picker, a colour
 * well). The kit's other accessories (a leading custom view, a pop-up menu, a detail button with its own action) are
 * `accessories` (`NCCellAccessory`), set once the row has drawn (`row.updateComplete.then(…)`): the row sets its own
 * from `accessory` as it first draws (Patterns/Reminders app, Patterns/Settings app).
 */
export default { title: 'Shell/Row', tags: ['autodocs'] };

const list = (rows, context, appearance = 'insetGrouped') => panel(html`<nc-list appearance=${appearance} style="width:100%"><nc-section>${rows}</nc-section></nc-list>`,
  { appearance: appearanceOf(context), padding: 0, align: 'stretch', ground: appearance === 'plain' ? 'plain' : 'grouped' });

/** A place: its symbol, its name, a count, a chevron. */
export const Place = { render: (args, context) => list(html`
  <nc-row text="Notes" symbol="folder" value="3" accessory="chevron"></nc-row>
  <nc-row text="Recently Deleted" symbol="trash" value="2" accessory="chevron"></nc-row>`, context) };
/** An item: its title over when, then the start of its text. No chevron: the whole row opens it. */
export const Item = { render: (args, context) => list(html`
  <nc-row text="Shopping" subtitle="09:30  Milk, eggs, coffee beans"></nc-row>
  <nc-row text="Christmas cards" subtitle="Yesterday  Still to send: Grandma, the neighbours"></nc-row>`, context) };
/** Settings: a tile, a switch, a value that opens a choice, a checkmark on the chosen one. */
export const Settings = { render: (args, context) => list(html`
  <nc-row text="Sync" symbol="arrow.triangle.2.circlepath" tile="systemBlue" accessory="switch" on></nc-row>
  <nc-row text="Sort Notes By" value="Date Edited" accessory="chevron"></nc-row>
  <nc-row text="Date Edited" accessory="checkmark"></nc-row>
  <nc-row text="Title"></nc-row>`, context) };
/** Actions: a button row in the tint, a destructive one in red, a disabled one. */
export const Actions = { render: (args, context) => list(html`
  <nc-row text="Add Folder" action></nc-row>
  <nc-row text="Delete All Notes" destructive></nc-row>
  <nc-row text="Export (needs a folder)" disabled></nc-row>`, context) };
